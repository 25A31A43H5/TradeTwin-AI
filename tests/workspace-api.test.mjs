import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function freePort(){return new Promise(resolve=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});}
test('SQLite API: guest history, registration, separate accounts, login, validation, restart, and AI fallback',async t=>{
 const folder=mkdtempSync(join(tmpdir(),'tradetwin-api-'));
 const port=await freePort(),origin='http://127.0.0.1:'+port;
 let child;
 async function start(){child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:String(port),TRADETWIN_DB_PATH:join(folder,'test.sqlite'),GEMINI_API_KEY:''},stdio:'ignore'});for(let i=0;i<100;i++){try{const r=await fetch(origin+'/api/health');if(r.ok)return;}catch{}await wait(40);}throw Error('Server failed to start');}
 async function stop(){if(child&&child.exitCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited;}}
 t.after(async()=>{await stop();rmSync(folder,{recursive:true,force:true});});
 const jar=new Map();
 async function req(path,method='GET',payload,holder=jar){
  const res=await fetch(origin+path,{method,headers:{origin,cookie:[...holder].map(([k,v])=>k+'='+v).join('; '),...(payload!==undefined?{'Content-Type':'application/json'}:{})},body:payload===undefined?undefined:JSON.stringify(payload)});
  for(const value of res.headers.getSetCookie()){const [key,val]=value.split(';')[0].split('=');if(val)holder.set(key,val);else holder.delete(key);}
  return {status:res.status,data:await res.json()};
 }
 await start();
 let r=await req('/api/session');assert.equal(r.status,200);assert.equal(r.data.user,null);assert.deepEqual(r.data.snapshot.entries,[]);
 const item={id:randomUUID(),at:new Date().toISOString(),kind:'trust',score:40,band:'Ambiguous / Elevated Indicators',categories:['urgent_payment'],count:1};
 const snapshot={entries:[item],completedIds:['mod-phishing']};
 assert.equal((await req('/api/workspace','PUT',snapshot)).status,200);
 assert.equal((await req('/api/session')).data.snapshot.entries.length,1);
 assert.equal((await req('/api/workspace','PUT',{...snapshot,rawMessage:'do not store'})).status,400);
 const userA={name:'Demo A',email:'demo-a@example.invalid',password:'OnlyForTest2026!'};
 const userB={name:'Demo B',email:'demo-b@example.invalid',password:'OnlyForTest2026!'};
 r=await req('/api/auth/register','POST',userA);assert.equal(r.status,201);assert.deepEqual(r.data.snapshot.entries,[]);
 assert.equal((await req('/api/workspace','PUT',snapshot)).status,200);
 const jarB=new Map();
 r=await req('/api/auth/register','POST',userB,jarB);assert.equal(r.status,201);assert.deepEqual(r.data.snapshot.entries,[]);
 assert.equal((await req('/api/session','GET',undefined,jarB)).data.snapshot.entries.length,0);
 assert.equal((await req('/api/auth/logout','POST',{})).status,200);
 assert.equal((await req('/api/session')).data.user,null);
 assert.equal((await req('/api/auth/login','POST',{email:userA.email,password:'WrongPassword'})).status,401);
 assert.equal((await req('/api/auth/login','POST',{email:userA.email,password:userA.password})).status,200);
 await stop();await start();
 r=await req('/api/session');assert.equal(r.data.user.email,userA.email);assert.equal(r.data.snapshot.entries.length,1);
 assert.equal((await req('/api/workspace','PUT',{entries:[],completedIds:[]})).status,200);
 assert.equal((await req('/api/session')).data.snapshot.entries.length,0);
 r=await req('/api/ai/learning-coach','POST',{question:'What is market risk?',language:'en'});assert.equal(r.status,503);assert.equal(r.data.code,'GEMINI_NOT_CONFIGURED');
});
