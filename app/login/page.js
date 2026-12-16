'use client';
import {useState,Suspense} from 'react';
import Link from 'next/link';
import {useRouter,useSearchParams} from 'next/navigation';
import {AuthShell,Field,PasswordField} from '../components/AuthShell';
import {validateLogin} from '../../lib/auth';
import {loginApi,demoLoginApi} from '../components/auth';

function LoginForm(){
 const router=useRouter(); const params=useSearchParams();
 const next=params.get('next');
 const dest=next&&next.startsWith('/')&&!next.startsWith('//')?next:'/admin';
 const [email,setEmail]=useState(''); const [pw,setPw]=useState('');
 const [remember,setRemember]=useState(true);
 const [errors,setErrors]=useState({}); const [busy,setBusy]=useState(false);
 const [forgot,setForgot]=useState(false);

 async function submit(e){
  e.preventDefault();
  const v=validateLogin({email,password:pw}); setErrors(v.errors);
  if(!v.ok)return;
  setBusy(true);
  const r=await loginApi(v.value.email,pw,remember);
  setBusy(false);
  if(!r.ok){setErrors({form:r.message||'লগইন হয়নি'});return;}
  router.push(dest); router.refresh();
 }
 return(<AuthShell title="Welcome Back" sub="Merchant panel-এ ঢুকতে লগইন করুন"
  footer={<p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
   নতুন merchant? <Link href="/signup" style={{color:'#067647',fontWeight:700}}>Sign Up করুন</Link></p>}>
  <form onSubmit={submit} noValidate>
   <Field id="login-email" label="Email" type="email" value={email}
    error={errors.email} onChange={e=>setEmail(e.target.value)}
    placeholder="you@example.com" autoComplete="email"/>
   <PasswordField id="login-pw" label="Password" value={pw} onChange={setPw}
    error={errors.password} autoComplete="current-password"/>
   {errors.form&&<p className="field-error" role="alert">{errors.form}</p>}
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',margin:'4px 0 18px',fontSize:14}}>
    <label htmlFor="remember" style={{display:'flex',gap:8,alignItems:'center',fontWeight:500}}>
     <input id="remember" type="checkbox" checked={remember}
      onChange={e=>setRemember(e.target.checked)} style={{width:'auto',margin:0}}/>
     Remember me</label>
    <button type="button" className="link-btn" onClick={()=>setForgot(!forgot)}
     aria-expanded={forgot}>Forgot password?</button>
   </div>
   {forgot&&<p className="field-ok" role="status" style={{background:'#fff8e6',border:'1px solid #f0d48a',borderRadius:12,padding:'12px 14px',color:'#7a5b00'}}>
    Test mode-এ email reset চালু নেই — আসল email পাঠানো হয় না। Password
    ভুলে গেলে নতুন email দিয়ে <Link href="/signup" style={{fontWeight:700}}>sign up</Link> করুন,
    অথবা নিচের demo account দিয়ে ঢুকুন। Production-এ email reset link বসবে।</p>}
   <button type="submit" className="btn" style={{width:'100%'}} disabled={busy}>
    {busy?'লগইন হচ্ছে…':'Log In'}</button>
   <button type="button" className="btn ghost" style={{width:'100%',marginTop:10}}
    onClick={async()=>{const r=await demoLoginApi(); if(r.ok){router.push(dest);router.refresh();} else setErrors({form:r.message});}}>
    Demo account দিয়ে ঢুকুন</button>
  </form>
 </AuthShell>);
}
export default function Login(){
 return(<Suspense fallback={null}><LoginForm/></Suspense>);
}
