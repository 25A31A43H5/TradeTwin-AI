import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { emptyWorkspace, type HistoryEntry, type WorkspaceSnapshot } from '../utils/history';
type User={name:string;email:string};
type Session={user:User|null;snapshot:WorkspaceSnapshot;updatedAt:number|null};
type StorageState='checking'|'saving'|'database'|'offline';
type Context={ user:User|null; snapshot:WorkspaceSnapshot; storage:StorageState; record:(e:HistoryEntry)=>void; toggleComplete:(id:string)=>void; clear:()=>void; authenticate:(mode:'login'|'register',input:{email:string;password:string;name?:string})=>Promise<void>; logout:()=>Promise<void>; refresh:()=>Promise<void> };
const C=createContext<Context|null>(null);
const KEY='tradetwin-guest-v1';
function cache():{snapshot:WorkspaceSnapshot;dirty:boolean}{
 try{const x=JSON.parse(localStorage.getItem(KEY)??'null'); if(x&&Array.isArray(x.snapshot?.entries)&&Array.isArray(x.snapshot?.completedIds)) return x;}catch{}
 return {snapshot:emptyWorkspace(),dirty:false};
}
function setCache(snapshot:WorkspaceSnapshot,dirty:boolean){try{localStorage.setItem(KEY,JSON.stringify({snapshot,dirty}));}catch{}}
async function api<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const res=await fetch(path,{method,headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',signal:AbortSignal.timeout(6000)});
 let data: any; try { data=await res.json(); } catch { throw new Error('Local backend is unavailable. Start it and try again.'); }
 if(!res.ok)throw new Error(data.error??'Unable to reach the database.');
 return data as T;
}
export function WorkspaceProvider({children}:{children:ReactNode}){
 const [snapshot,setSnapshot]=useState(()=>cache().snapshot);
 const [user,setUser]=useState<User|null>(null);
 const [storage,setStorage]=useState<StorageState>('checking');
 const ref=useRef(snapshot), userRef=useRef<User|null>(null), online=useRef(false), epoch=useRef(0);
 const pending=useRef<Promise<void>>(Promise.resolve());
 const modified=useRef(false);
 const started=useRef(false);
 function swap(next:WorkspaceSnapshot){ref.current=next;setSnapshot(next);}
 function save(next:WorkspaceSnapshot){
  const e=epoch.current;
  if(!userRef.current)setCache(next,true);
  modified.current=true;
  if(!online.current){setStorage('offline');return;}
  setStorage('saving');
  pending.current=pending.current.catch(()=>{}).then(async()=>{
   if(e!==epoch.current)return;
   try{
    await api('/api/workspace','PUT',next);
    if(e===epoch.current&&ref.current===next){modified.current=false;setStorage('database');if(!userRef.current)setCache(next,false);}
   }catch{if(e===epoch.current){online.current=false;setStorage('offline');}}
  });
 }
 function applySession(data:Session){
  const local=cache();
  const sameAccount=data.user&&userRef.current?.email===data.user.email;
  const pendingAccount=sameAccount&&modified.current;
  const next=pendingAccount?ref.current:!data.user&&(local.dirty||data.updatedAt===null)?local.snapshot:data.snapshot;
  epoch.current++;userRef.current=data.user;setUser(data.user);swap(next);online.current=true;modified.current=false;setStorage('database');
  if(pendingAccount||(!data.user&&(local.dirty||(data.updatedAt===null&&(next.entries.length||next.completedIds.length)))))save(next);
  else if(!data.user)setCache(next,false);
 }
 async function refresh(){
  await pending.current;
  try{applySession(await api<Session>('/api/session'));}catch{online.current=false;setStorage('offline');}
 }
 useEffect(()=>{if(!started.current){started.current=true;void refresh();}},[]);
 function change(next:WorkspaceSnapshot){swap(next);save(next);}
 function record(entry:HistoryEntry){change({...ref.current,entries:[entry,...ref.current.entries].slice(0,100)});}
 function toggleComplete(id:string){const old=ref.current.completedIds;change({...ref.current,completedIds:old.includes(id)?old.filter(x=>x!==id):[...old,id]});}
 function clear(){change(emptyWorkspace());}
 async function authenticate(mode:'login'|'register',input:{email:string;password:string;name?:string}){
  await pending.current;
  applySession(await api<Session>('/api/auth/'+mode,'POST',input));
 }
 async function logout(){
  await pending.current; await api('/api/auth/logout','POST',{});
  modified.current=false;applySession(await api<Session>('/api/session'));
 }
 return <C.Provider value={{user,snapshot,storage,record,toggleComplete,clear,authenticate,logout,refresh}}>{children}</C.Provider>;
}
export function useWorkspace(){const x=useContext(C);if(!x)throw new Error('WorkspaceProvider required');return x;}
