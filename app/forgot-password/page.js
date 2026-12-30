'use client';
import {useState} from 'react';
import Link from 'next/link';
import {AuthShell,Field} from '../components/AuthShell';
import {useAuthConfig} from '../components/GoogleButton';
import {isValidEmail} from '../../lib/auth';

export default function ForgotPassword(){
 const cfg=useAuthConfig();
 const [email,setEmail]=useState(''); const [busy,setBusy]=useState(false);
 const [msg,setMsg]=useState(null);
 async function submit(e){
  e.preventDefault();
  if(!isValidEmail(email)){setMsg({ok:false,text:'সঠিক email দিন'});return;}
  setBusy(true); setMsg(null);
  try{
   const r=await fetch('/api/auth/forgot',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
   const d=await r.json().catch(()=>({}));
   setMsg({ok:r.ok,text:d.message||'কিছু একটা সমস্যা হয়েছে'});
  }catch{setMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন'});}
  setBusy(false);
 }
 return(<AuthShell title="Password ভুলে গেছেন?"
  sub="Account-এর email দিন — password reset link পাঠানো হবে (১ ঘণ্টা মেয়াদ, একবারই কাজ করবে)"
  footer={<p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
   মনে পড়েছে? <Link href="/login" style={{color:'#067647',fontWeight:700}}>Login করুন</Link></p>}>
  {!cfg.mailEnabled
   ?<p className="field-ok" role="status" style={{background:'#fff8e6',border:'1px solid #f0d48a',borderRadius:12,padding:'12px 14px',color:'#7a5b00'}}>
     Email দিয়ে password reset এখনো চালু হয়নি — admin-এর সাথে যোগাযোগ করুন।</p>
   :<form onSubmit={submit} noValidate>
     <Field id="fp-email" label="Email" type="email" value={email}
      onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"
      autoComplete="email"/>
     {msg&&<p className={msg.ok?'field-ok':'field-error'} role={msg.ok?'status':'alert'}>{msg.text}</p>}
     <button type="submit" className="btn" style={{width:'100%',marginTop:14}} disabled={busy}>
      {busy?'পাঠানো হচ্ছে…':'Reset link পাঠান'}</button>
    </form>}
 </AuthShell>);
}
