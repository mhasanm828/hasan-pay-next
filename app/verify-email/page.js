'use client';
import {useEffect,useState,Suspense} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {AuthShell} from '../components/AuthShell';

function Inner(){
 const token=useSearchParams().get('token')||'';
 const [msg,setMsg]=useState(null);
 useEffect(()=>{(async()=>{
  if(!token){setMsg({ok:false,text:'Verification link অসম্পূর্ণ — email-এর link থেকে আবার আসুন।'});return;}
  try{
   const r=await fetch('/api/auth/verify',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
   const d=await r.json().catch(()=>({}));
   setMsg({ok:r.ok,text:d.message||'কিছু একটা সমস্যা হয়েছে'});
  }catch{setMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন'});}
 })();},[token]);
 return(<AuthShell title="Email verification" sub="Hasan Pay merchant account"
  footer={<p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
   <Link href="/login" style={{color:'#067647',fontWeight:700}}>Login করুন</Link></p>}>
  {!msg?<p role="status">Verify করা হচ্ছে…</p>
   :<p className={msg.ok?'field-ok':'field-error'} role={msg.ok?'status':'alert'}>{msg.text}</p>}
 </AuthShell>);
}
export default function VerifyEmail(){
 return(<Suspense fallback={null}><Inner/></Suspense>);
}
