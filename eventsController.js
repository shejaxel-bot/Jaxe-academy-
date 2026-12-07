// Shared public events and academic-calendar management.
const db = require('./db');

const clean = (value, max, required = false) => {
  if (typeof value !== 'string') return required ? null : '';
  const text = value.trim();
  if ((required && !text) || text.length > max) return null;
  return text;
};
const validDate = value => {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const validTime = value => value === '' || value == null || (typeof value === 'string' && /^([01]\\d|2[0-3]):[0-5]\\d(:[0-5]\\d)?$/.test(value));
const fail = (res, status, message) => res.status(status).json({ success:false, message });
function validate(body = {}) {
  const title = clean(body.title, 200, true);
  const description = clean(body.description || '', 5000);
  const location = clean(body.location || '', 200);
  const category = clean(body.category || 'Event', 80, true);
  const audience = clean(body.audience || 'All Students', 120, true);
  const eventDate = body.event_date;
  const endDate = body.end_date || null;
  const startTime = body.start_time || null;
  const endTime = body.end_time || null;
  if (!title || description === null || location === null || !category || !audience) return { error:'Enter valid title, description, location, category and audience values.' };
  if (!validDate(eventDate)) return { error:'Enter a real event date in YYYY-MM-DD format.' };
  if (endDate && (!validDate(endDate) || endDate < eventDate)) return { error:'The end date must be a valid date on or after the start date.' };
  if (!validTime(startTime) || !validTime(endTime)) return { error:'Enter valid 24-hour start and end times.' };
  if (startTime && endTime && endTime < startTime) return { error:'End time cannot be earlier than start time.' };
  return { data:{ title, description, event_date:eventDate, end_date:endDate, start_time:startTime, end_time:endTime, location, category, audience } };
}
exports.listPublic = async (_req,res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id,title,description,event_date,end_date,start_time,end_time,location,category,audience FROM events WHERE is_published=1 ORDER BY event_date ASC, start_time ASC, id ASC'
    );
    return res.json({success:true,data:rows});
  } catch (err) {
    console.error('Public events load failed:',err);
    return fail(res,500,'Events are temporarily unavailable.');
  }
};
exports.listAdmin = async (_req,res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id,title,description,event_date,end_date,start_time,end_time,location,category,audience,is_published FROM events ORDER BY event_date DESC, id DESC'
    );
    return res.json({success:true,data:rows});
  } catch (err) {
    console.error('Admin events load failed:',err);
    return fail(res,500,'Unable to load school events.');
  }
};
exports.create = async (req,res) => {
  const parsed=validate(req.body);
  if(parsed.error)return fail(res,400,parsed.error);
  try {
    const d=parsed.data;
    const [result]=await db.execute(
      'INSERT INTO events(title,description,event_date,end_date,start_time,end_time,location,category,audience,is_published,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
      [d.title,d.description||null,d.event_date,d.end_date,d.start_time,d.end_time,d.location||null,d.category,d.audience,(req.body.is_published===false||req.body.is_published===0||req.body.is_published==='0')?0:1,req.user.id]
    );
    return res.status(201).json({success:true,message:'Calendar item created.',id:result.insertId});
  } catch(err) {
    console.error('Create event failed:',err);
    return fail(res,500,'Unable to create this calendar item.');
  }
};
exports.update = async (req,res) => {
  const id=Number(req.params.id), parsed=validate(req.body);
  if(!Number.isSafeInteger(id)||id<1)return fail(res,400,'Invalid calendar item ID.');
  if(parsed.error)return fail(res,400,parsed.error);
  try {
    const d=parsed.data;
    const published = req.body?.is_published === undefined ? null : ([true,1,'1'].includes(req.body.is_published) ? 1 : ([false,0,'0'].includes(req.body.is_published) ? 0 : undefined));
    if (published === undefined) return fail(res,400,'is_published must be true or false.');
    const [result]=await db.execute(
      'UPDATE events SET title=?,description=?,event_date=?,end_date=?,start_time=?,end_time=?,location=?,category=?,audience=?,is_published=COALESCE(?,is_published) WHERE id=?',
      [d.title,d.description||null,d.event_date,d.end_date,d.start_time,d.end_time,d.location||null,d.category,d.audience,published,id]
    );
    if(!result.affectedRows){const [exists]=await db.execute('SELECT id FROM events WHERE id=? LIMIT 1',[id]);if(!exists.length)return fail(res,404,'Calendar item not found.');}
    return res.json({success:true,message:'Calendar item updated.'});
  } catch(err) {
    console.error('Update event failed:',err);
    return fail(res,500,'Unable to update this calendar item.');
  }
};
exports.setPublished = async (req,res) => {
  const id=Number(req.params.id), published=req.body?.is_published;
  if(!Number.isSafeInteger(id)||id<1)return fail(res,400,'Invalid calendar item ID.');
  if(typeof published!=='boolean')return fail(res,400,'is_published must be true or false.');
  try {
    const [result]=await db.execute('UPDATE events SET is_published=? WHERE id=?',[published?1:0,id]);
    if(!result.affectedRows)return fail(res,404,'Calendar item not found.');
    return res.json({success:true,message:published?'Calendar item published.':'Calendar item hidden from public pages.'});
  } catch(err) {
    console.error('Publish event failed:',err);
    return fail(res,500,'Unable to change publication status.');
  }
};
exports.remove = async (req,res) => {
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1)return fail(res,400,'Invalid calendar item ID.');
  try {
    const [result]=await db.execute('DELETE FROM events WHERE id=?',[id]);
    if(!result.affectedRows)return fail(res,404,'Calendar item not found.');
    return res.json({success:true,message:'Calendar item deleted.'});
  } catch(err) {
    console.error('Delete event failed:',err);
    return fail(res,500,'Unable to delete this calendar item.');
  }
};
