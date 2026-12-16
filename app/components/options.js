'use client';
// Payment options come from the database via the server, so an admin
// enable/disable/add applies to every customer's checkout. If the
// database is not set up, this returns the setup error — no defaults
// are shown as if they were real.
export async function fetchOptions(){
 try{
  const r=await fetch('/api/options',{cache:'no-store'});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&Array.isArray(d.options))return {options:d.options,mode:d.mode,error:''};
  return {options:[],mode:d.mode||'setup-required',
   error:d.message||'Payment options লোড হয়নি'};
 }catch{return {options:[],mode:'setup-required',error:'সার্ভারে সংযোগ হয়নি'};}
}
export async function saveOptionsApi(options){
 try{
  const r=await fetch('/api/options',{method:'PUT',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({options})});
  const d=await r.json().catch(()=>({}));
  return {status:r.status,...d};
 }catch{return {ok:false,message:'সার্ভারে সংযোগ হয়নি'};}
}
