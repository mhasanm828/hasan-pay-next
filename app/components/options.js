'use client';
// Payment options come from the server (database when DATABASE_URL is set),
// so an admin enable/disable applies to every customer's checkout.
import {DEFAULT_OPTIONS} from '../../lib/options';
export async function fetchOptions(){
 try{
  const r=await fetch('/api/options',{cache:'no-store'});
  const d=await r.json();
  if(r.ok&&Array.isArray(d.options))return {options:d.options,mode:d.mode};
 }catch{}
 return {options:DEFAULT_OPTIONS.map(o=>({...o})),mode:'offline-defaults'};
}
export async function saveOptionsApi(options){
 try{
  const r=await fetch('/api/options',{method:'PUT',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({options})});
  const d=await r.json().catch(()=>({}));
  return {status:r.status,...d};
 }catch{return {ok:false,message:'সার্ভারে সংযোগ হয়নি'};}
}
export const defaultOptions=()=>DEFAULT_OPTIONS.map(o=>({...o}));
