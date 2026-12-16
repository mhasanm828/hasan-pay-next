'use client';
// Payment options come from the database via the server, so an admin
// enable/disable/add applies to every customer's checkout. If the
// database is not set up, this returns the setup error — no defaults
// are shown as if they were real.
// mid = merchant id (HP-...) from the checkout link: only that
// merchant's options come back. Without mid, a logged-in admin gets
// their own options; logged out it errors with 'Merchant ID লাগবে'.
export async function fetchOptions(mid){
 try{
  const r=await fetch('/api/options'+(mid?'?mid='+encodeURIComponent(mid):''),
   {cache:'no-store'});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&Array.isArray(d.options))
   return {options:d.options,mode:d.mode,merchant:d.merchant||null,error:''};
  return {options:[],mode:d.mode||'setup-required',merchant:null,
   error:d.message||'Payment options লোড হয়নি'};
 }catch{return {options:[],mode:'setup-required',merchant:null,error:'সার্ভারে সংযোগ হয়নি'};}
}
export async function saveOptionsApi(options){
 // Hard timeout: never sit on "সেভ হচ্ছে…" forever. On timeout the admin
 // gets a clear message and can retry; the server save is atomic.
 const ctrl=new AbortController();
 const timer=setTimeout(()=>ctrl.abort(),20000);
 try{
  const r=await fetch('/api/options',{method:'PUT',signal:ctrl.signal,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({options})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok&&!d.message)d.message='সেভ হয়নি (সার্ভার '+r.status+') — আবার চেষ্টা করুন';
  return {status:r.status,...d};
 }catch(e){
  return {ok:false,message:e?.name==='AbortError'
   ?'সেভ হতে বেশি সময় লাগছে — ইন্টারনেট দেখে আবার চেষ্টা করুন'
   :'সার্ভারে সংযোগ হয়নি — আবার চেষ্টা করুন'};
 }finally{clearTimeout(timer);}
}
