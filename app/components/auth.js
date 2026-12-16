'use client';
// Client for the server auth API (database-backed). Session lives in an
// httpOnly cookie set by the server — nothing sensitive in the browser.
async function post(path,body){
 try{
  const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(body||{})});
  const d=await r.json().catch(()=>({}));
  return {status:r.status,...d};
 }catch{return {ok:false,message:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন'};}
}
export const signupApi=(fields,password)=>post('/api/auth/signup',{...fields,password,confirm:password,agree:true});
export const loginApi=async(email,password,remember)=>{
 const r=await post('/api/auth/login',{email,password,remember});
 if(r.ok&&r.user){mePromise=null; // stale pre-login null check must not bounce Admin back to Welcome Back
  try{sessionStorage.setItem('hp-user',JSON.stringify(r.user));}catch{}}
 return r;};
export const logoutApi=async()=>{try{sessionStorage.removeItem('hp-user');}catch{} mePromise=null; return post('/api/auth/logout');};
let mePromise=null;
// Cached user (name/business only, no secrets) so Admin renders
// instantly on refresh instead of flashing "Login যাচাই হচ্ছে…";
// the server session is still verified in the background.
export function cachedUser(){
 try{return JSON.parse(sessionStorage.getItem('hp-user')||'null');}catch{return null;}
}
export function fetchMe(){
 if(mePromise)return mePromise;
 mePromise=(async()=>{
  try{
   const r=await fetch('/api/auth/me',{cache:'no-store'});
   const d=await r.json().catch(()=>({}));
   try{
    if(d.user)sessionStorage.setItem('hp-user',JSON.stringify(d.user));
    else sessionStorage.removeItem('hp-user');
   }catch{}
   return {user:d.user||null,mode:d.mode||'setup-required',
    setupError:r.status===503?(d.message||'Database সেটআপ হয়নি'):''};
  }catch{return {user:null,mode:'setup-required',setupError:'সার্ভারে সংযোগ হয়নি'};}
  finally{setTimeout(()=>{mePromise=null;},3000);}
 })();
 return mePromise;
}
