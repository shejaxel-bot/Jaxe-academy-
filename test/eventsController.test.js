const test = require('node:test');
const assert = require('node:assert/strict');
const dbPath = require.resolve('../db');
const controllerPath = require.resolve('../eventsController');
function response(){return {statusCode:200,body:null,status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}}}
function load(db){require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:db};delete require.cache[controllerPath];return require('../eventsController');}
test('event creation rejects invalid calendar dates before database access',async()=>{
 let called=false;const ctrl=load({execute:async()=>{called=true;}});const res=response();
 await ctrl.create({body:{title:'Test',event_date:'2026-02-30'},user:{id:1}},res);
 assert.equal(res.statusCode,400);assert.equal(called,false);
});
test('event creation persists validated content and publisher',async()=>{
 let query;const ctrl=load({execute:async(sql,params)=>{query={sql,params};return [{insertId:9},[]];}});const res=response();
 await ctrl.create({body:{title:'Science Fair',event_date:'2026-05-08',category:'Academic',audience:'All Students',is_published:true},user:{id:4}},res);
 assert.equal(res.statusCode,201);assert.match(query.sql,/INSERT INTO events/);assert.equal(query.params[0],'Science Fair');assert.equal(query.params[10],4);
});
test('event updates reject an end time before the start time',async()=>{
 let called=false;const ctrl=load({execute:async()=>{called=true;}});const res=response();
 await ctrl.update({params:{id:'3'},body:{title:'Test',event_date:'2026-05-08',start_time:'14:00',end_time:'12:00'}},res);
 assert.equal(res.statusCode,400);assert.equal(called,false);
});
