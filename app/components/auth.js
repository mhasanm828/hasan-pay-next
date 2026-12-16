'use client';
// Client for the server auth API. Session lives in an httpOnly cookie set
// by the server — nothing sensitive is stored in the browser.
async function post(path,body){
 try{
  const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(body||{})});
  const d=await r.json().catch(()=>({}));
  return {status:r.status,...d};
 }catch{return {ok:false,message:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন'};}
}
export const signupApi=(fields,password)=>post('/api/auth/signup',{...fields,password,agree:true});
export const loginApi=(email,password,remember)=>post('/api/auth/login',{email,password,remember});
export const demoLoginApi=()=>post('/api/auth/demo');
export const logoutApi=()=>post('/api/auth/logout');
export async function fetchMe(){
 try{
  const r=await fetch('/api/auth/me',{cache:'no-store'});
  const d=await r.json().catch(()=>({}));
  return {user:d.user||null,mode:d.mode||'demo-memory'};
 }catch{return {user:null,mode:'demo-memory'};}
}
