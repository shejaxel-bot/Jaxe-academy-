// Physical library inventory, circulation and borrower lookup.
const db = require('./db');

const clean = (value) => typeof value === 'string' ? value.trim() : '';
const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0;
const validDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const handleError = (label, res, err) => {
  console.error(label, err);
  if (err.code === 'ER_DUP_ENTRY') return fail(res, 409, 'A book with this ISBN is already registered.');
  return fail(res, 500, 'The library request could not be completed.');
};

async function findBorrower(conn, type, schoolId) {
  if (type === 'student') {
    const [rows] = await conn.execute(
      `SELECT u.id, u.user_code, u.full_name, u.email, s.reg_number AS school_id,
              c.name AS class_name, 'student' AS borrower_type
       FROM students s JOIN users u ON u.id = s.user_id
       LEFT JOIN classes c ON c.id = s.class_id
       WHERE s.reg_number = ? AND s.status = 'active'
         AND u.role = 'student' AND u.is_active = 1 LIMIT 1`,
      [schoolId]
    );
    return rows[0] || null;
  }
  if (type === 'teacher') {
    const [rows] = await conn.execute(
      `SELECT id, user_code, full_name, email, user_code AS school_id,
              NULL AS class_name, 'teacher' AS borrower_type
       FROM users WHERE user_code = ? AND role = 'teacher' AND is_active = 1 LIMIT 1`,
      [schoolId]
    );
    return rows[0] || null;
  }
  return null;
}

exports.getSummary = async (_req, res) => {
  try {
    const [books] = await db.execute(
      `SELECT COUNT(*) AS title_count, COALESCE(SUM(total_copies),0) AS total_copies,
              COALESCE(SUM(available_copies),0) AS available_copies,
              COALESCE(SUM(total_copies-available_copies),0) AS borrowed_copies,
              COALESCE(SUM(CASE WHEN available_copies <= 1 THEN 1 ELSE 0 END),0) AS low_stock_titles
       FROM library_books WHERE status='active'`
    );
    const [loans] = await db.execute(
      `SELECT COUNT(*) AS active_loans,
              SUM(CASE WHEN due_date<CURRENT_DATE THEN 1 ELSE 0 END) AS overdue_loans
       FROM library_loans WHERE status='borrowed'`
    );
    return res.json({ success:true, summary:{...books[0],...loans[0]} });
  } catch (err) { return handleError('Library summary failed:',res,err); }
};

exports.listBooks = async (req,res) => {
  const search=clean(req.query?.search), category=clean(req.query?.category);
  const status=clean(req.query?.status)||'active';
  if(!['active','archived','all'].includes(status)) return fail(res,400,'Invalid book status filter.');
  try {
    const conditions=[],params=[];
    if(status!=='all'){conditions.push('b.status=?');params.push(status);}
    if(category){conditions.push('b.category=?');params.push(category);}
    if(search){conditions.push('(b.title LIKE ? OR b.author LIKE ? OR b.isbn LIKE ? OR b.shelf_location LIKE ?)');params.push(...Array(4).fill('%'+search+'%'));}
    const where=conditions.length?'WHERE '+conditions.join(' AND '):'';
    const [books]=await db.execute(
      `SELECT b.id,b.isbn,b.title,b.author,b.publisher,b.category,b.shelf_location,
              b.total_copies,b.available_copies,b.status,b.created_at,
              (b.total_copies-b.available_copies) AS borrowed_copies
       FROM library_books b ${where} ORDER BY b.title ASC LIMIT 500`,params);
    return res.json({success:true,books});
  } catch(err){return handleError('Library book listing failed:',res,err);}
};

exports.createBook = async (req,res) => {
  const b=req.body||{},title=clean(b.title),author=clean(b.author),isbn=clean(b.isbn)||null;
  const publisher=clean(b.publisher)||null,category=clean(b.category)||'General',shelf=clean(b.shelf_location),total=Number(b.total_copies);
  if(!title||title.length>180||!author||author.length>150||(isbn&&isbn.length>20)||(publisher&&publisher.length>150)||category.length>80||!shelf||shelf.length>80||!Number.isSafeInteger(total)||total<1||total>100000)
    return fail(res,400,'Enter a valid title, author, shelf location and total number of copies.');
  try {
    const [result]=await db.execute(
      `INSERT INTO library_books(isbn,title,author,publisher,category,shelf_location,total_copies,available_copies,created_by)
       VALUES(?,?,?,?,?,?,?,?,?)`,
      [isbn,title,author,publisher,category,shelf,total,total,req.user.id]);
    return res.status(201).json({success:true,message:'Book added to the library inventory.',book_id:result.insertId});
  } catch(err){return handleError('Library book creation failed:',res,err);}
};

exports.updateBook = async (req,res) => {
  const id=Number(req.params.id),b=req.body||{},title=clean(b.title),author=clean(b.author),isbn=clean(b.isbn)||null;
  const publisher=clean(b.publisher)||null,category=clean(b.category)||'General',shelf=clean(b.shelf_location),total=Number(b.total_copies);
  if(!validId(id)||!title||title.length>180||!author||author.length>150||(isbn&&isbn.length>20)||(publisher&&publisher.length>150)||category.length>80||!shelf||shelf.length>80||!Number.isSafeInteger(total)||total<1||total>100000)
    return fail(res,400,'Enter valid book details and a total copy count of at least one.');
  let conn;
  try {
    conn=await db.getConnection();await conn.beginTransaction();
    const [rows]=await conn.execute('SELECT total_copies,available_copies FROM library_books WHERE id=? FOR UPDATE',[id]);
    if(!rows.length){await conn.rollback();return fail(res,404,'Book not found.');}
    const borrowed=Number(rows[0].total_copies)-Number(rows[0].available_copies);
    if(total<borrowed){await conn.rollback();return fail(res,409,'Total copies cannot be lower than the number currently borrowed.');}
    const available=total-borrowed;
    await conn.execute(
      `UPDATE library_books SET isbn=?,title=?,author=?,publisher=?,category=?,shelf_location=?,
       total_copies=?,available_copies=?,updated_by=? WHERE id=?`,
      [isbn,title,author,publisher,category,shelf,total,available,req.user.id,id]);
    await conn.commit();
    return res.json({success:true,message:'Book details and stock updated.',available_copies:available});
  } catch(err){if(conn){try{await conn.rollback();}catch{}}return handleError('Library book update failed:',res,err);}
  finally{if(conn)conn.release();}
};

exports.archiveBook = async (req,res) => {
  const id=Number(req.params.id);if(!validId(id))return fail(res,400,'Invalid book ID.');
  let conn;
  try {
    conn=await db.getConnection();await conn.beginTransaction();
    const [books]=await conn.execute('SELECT id FROM library_books WHERE id=? FOR UPDATE',[id]);
    if(!books.length){await conn.rollback();return fail(res,404,'Book not found.');}
    const [loans]=await conn.execute("SELECT COUNT(*) AS total FROM library_loans WHERE book_id=? AND status='borrowed'",[id]);
    if(Number(loans[0].total)>0){await conn.rollback();return fail(res,409,'Record all returns before archiving this book.');}
    await conn.execute("UPDATE library_books SET status='archived',updated_by=? WHERE id=?",[req.user.id,id]);
    await conn.commit();return res.json({success:true,message:'Book archived. Loan history preserved.'});
  } catch(err){if(conn){try{await conn.rollback();}catch{}}return handleError('Library book archive failed:',res,err);}
  finally{if(conn)conn.release();}
};

exports.lookupBorrower = async (req,res) => {
  const type=clean(req.params.type),schoolId=clean(req.params.schoolId);
  if(!['student','teacher'].includes(type)||!schoolId||schoolId.length>30)return fail(res,400,'Choose a student or teacher and enter their school ID.');
  try {
    const borrower=await findBorrower(db,type,schoolId);
    if(!borrower)return fail(res,404,'No active student or teacher was found with that ID.');
    return res.json({success:true,borrower});
  } catch(err){return handleError('Library borrower lookup failed:',res,err);}
};

exports.listLoans = async (req,res) => {
  const status=clean(req.query?.status)||'all',search=clean(req.query?.search);
  if(!['all','borrowed','returned','lost','overdue'].includes(status))return fail(res,400,'Invalid loan status filter.');
  try {
    const conditions=[],params=[];
    if(status==='overdue')conditions.push("l.status='borrowed' AND l.due_date<CURRENT_DATE");
    else if(status!=='all'){conditions.push('l.status=?');params.push(status);}
    if(search){conditions.push('(l.borrower_school_id LIKE ? OR u.full_name LIKE ? OR b.title LIKE ? OR b.isbn LIKE ?)');params.push(...Array(4).fill('%'+search+'%'));}
    const where=conditions.length?'WHERE '+conditions.join(' AND '):'';
    const [loans]=await db.execute(
      `SELECT l.id,l.book_id,b.title AS book_title,b.isbn,l.borrower_type,l.borrower_school_id,
              u.full_name AS borrower_name,l.issue_date,l.due_date,l.returned_at,l.status,
              CASE WHEN l.status='borrowed' AND l.due_date<CURRENT_DATE THEN 1 ELSE 0 END AS is_overdue,
              issuer.full_name AS issued_by_name,receiver.full_name AS returned_to_name
       FROM library_loans l JOIN library_books b ON b.id=l.book_id
       JOIN users u ON u.id=l.borrower_user_id JOIN users issuer ON issuer.id=l.issued_by
       LEFT JOIN users receiver ON receiver.id=l.returned_to ${where}
       ORDER BY CASE WHEN l.status='borrowed' AND l.due_date<CURRENT_DATE THEN 0 ELSE 1 END,
                l.due_date ASC,l.id DESC LIMIT 500`,params);
    return res.json({success:true,loans});
  } catch(err){return handleError('Library loan listing failed:',res,err);}
};

exports.issueBook = async (req,res) => {
  const b=req.body||{},bookId=Number(b.book_id),type=clean(b.borrower_type),schoolId=clean(b.borrower_school_id),dueDate=clean(b.due_date);
  if(!validId(bookId)||!['student','teacher'].includes(type)||!schoolId||schoolId.length>30||!validDate(dueDate))
    return fail(res,400,'Choose a book, borrower type, valid school ID and due date.');
  let conn;
  try {
    conn=await db.getConnection();await conn.beginTransaction();
    const [dateCheck]=await conn.execute('SELECT CASE WHEN ? < CURRENT_DATE THEN 1 ELSE 0 END AS is_past',[dueDate]);
    if(Number(dateCheck[0].is_past)){await conn.rollback();return fail(res,400,'The due date cannot be earlier than today.');}
    const [books]=await conn.execute("SELECT id,title,available_copies,status FROM library_books WHERE id=? FOR UPDATE",[bookId]);
    if(!books.length||books[0].status!=='active'){await conn.rollback();return fail(res,404,'Book is not in the active inventory.');}
    if(Number(books[0].available_copies)<1){await conn.rollback();return fail(res,409,'No available copy remains on the shelf.');}
    const borrower=await findBorrower(conn,type,schoolId);
    if(!borrower){await conn.rollback();return fail(res,404,'No active student or teacher was found with that ID.');}
    const [duplicates]=await conn.execute("SELECT id FROM library_loans WHERE book_id=? AND borrower_user_id=? AND status='borrowed' LIMIT 1 FOR UPDATE",[bookId,borrower.id]);
    if(duplicates.length){await conn.rollback();return fail(res,409,'This borrower already has an active loan for this book.');}
    const [result]=await conn.execute(
      `INSERT INTO library_loans(book_id,borrower_user_id,borrower_type,borrower_school_id,issued_by,issue_date,due_date)
       VALUES(?,?,?,?,?,CURRENT_DATE,?)`,
      [bookId,borrower.id,type,borrower.school_id,req.user.id,dueDate]);
    await conn.execute('UPDATE library_books SET available_copies=available_copies-1,updated_by=? WHERE id=?',[req.user.id,bookId]);
    await conn.commit();
    return res.status(201).json({success:true,message:'Book issued and loan recorded.',loan_id:result.insertId,borrower,book_title:books[0].title,due_date:dueDate});
  } catch(err){if(conn){try{await conn.rollback();}catch{}}return handleError('Library issue-book transaction failed:',res,err);}
  finally{if(conn)conn.release();}
};

exports.returnBook = async (req,res) => {
  const id=Number(req.params.id);if(!validId(id))return fail(res,400,'Invalid loan ID.');
  let conn;
  try {
    conn=await db.getConnection();await conn.beginTransaction();
    const [loanRefs]=await conn.execute('SELECT book_id FROM library_loans WHERE id=?',[id]);
    if(!loanRefs.length){await conn.rollback();return fail(res,404,'Loan record not found.');}
    await conn.execute('SELECT id FROM library_books WHERE id=? FOR UPDATE',[loanRefs[0].book_id]);
    const [loans]=await conn.execute('SELECT id,book_id,status FROM library_loans WHERE id=? FOR UPDATE',[id]);
    if(!loans.length){await conn.rollback();return fail(res,404,'Loan record not found.');}
    if(loans[0].status!=='borrowed'){await conn.rollback();return fail(res,409,'This loan has already been closed.');}
    await conn.execute("UPDATE library_loans SET status='returned',returned_at=CURRENT_TIMESTAMP,returned_to=? WHERE id=?",[req.user.id,id]);
    await conn.execute('UPDATE library_books SET available_copies=LEAST(total_copies,available_copies+1),updated_by=? WHERE id=?',[req.user.id,loans[0].book_id]);
    await conn.commit();return res.json({success:true,message:'Book returned. Shelf availability updated.'});
  } catch(err){if(conn){try{await conn.rollback();}catch{}}return handleError('Library return failed:',res,err);}
  finally{if(conn)conn.release();}
};
