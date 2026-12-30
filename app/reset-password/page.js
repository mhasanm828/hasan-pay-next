'use client';
import {useState,Suspense} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {AuthShell,PasswordField} from '../components/AuthShell';
import {passwordStrength} from '../../lib/auth';

function Inner(){
 const token=useSearchParams().get('token')||'';
 const [pw,setPw]=useState(''); const [confirm,setConfirm]=useState('');
 const [busy,setBusy]=useState(false); const [msg,setMsg]=useState(null);
 const strength=passwordStrength(pw);
 async function submit(e){
  e.preventDefault();
  if(!strength.ok){setMsg({ok:false,text:'Password কমপক্ষে ৮ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যাসহ দিন'});return;}
  if(pw!==confirm){setMsg({ok:false,text:'দুটি password মিলছে না'});return;}
  setBusy(true); setMsg(null);
  try{
   const r=await fetch('/api/auth/reset',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({token,password:pw,confirm})});
   const d=await r.json().catch(()=>({}));
   setMsg({ok:r.ok,text:d.message||'কিছু একটা সমস্যা হয়েছে'});
  }catch{setMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন'});}
  setBusy(false);
 }
 return(<AuthShell title="নতুন password বসান"
  sub="Password বদলালে সব device থেকে logout হয়ে যাবে — নতুন password দিয়ে আবার login করতে হবে"
  footer={<p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
   <Link href="/login" style={{color:'#067647',fontWeight:700}}>Login page-এ যান</Link></p>}>
  {!token
   ?<p className="field-error" role="alert">Reset link অসম্পূর্ণ — email-এর link থেকে আবার আসুন, অথবা <Link href="/forgot-password">নতুন link নিন</Link>।</p>
   :msg?.ok
   ?<p className="field-ok" role="status">{msg.text}</p>
   :<form onSubmit={submit} noValidate>
     <PasswordField id="rp-pw" label="নতুন password" value={pw}
      onChange={setPw} autoComplete="new-password"/>
     {pw&&<div className="strength" aria-live="polite">
      <div className="strength-bar" role="progressbar" aria-valuemin={0}
       aria-valuemax={5} aria-valuenow={strength.score} aria-label="Password strength">
       <i style={{width:(strength.score/5*100)+'%',
        background:['#b42318','#dc6803','#dc6803','#0a9d58','#067647','#067647'][strength.score]}}/></div>
      <small>Password শক্তি: <b>{strength.label}</b></small></div>}
     <PasswordField id="rp-confirm" label="Password আবার দিন" value={confirm}
      onChange={setConfirm} autoComplete="new-password"/>
     {msg&&<p className="field-error" role="alert">{msg.text}</p>}
     <button type="submit" className="btn" style={{width:'100%',marginTop:14}} disabled={busy}>
      {busy?'সেভ হচ্ছে…':'Password বদলান'}</button>
    </form>}
 </AuthShell>);
}
export default function ResetPassword(){
 return(<Suspense fallback={null}><Inner/></Suspense>);
}
