'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {AuthShell,Field,PasswordField} from '../components/AuthShell';
import {validateSignup,passwordStrength} from '../../lib/auth';
import {signupApi} from '../components/auth';
import {GoogleButton} from '../components/GoogleButton';

export default function Signup(){
 const router=useRouter();
 const [f,setF]=useState({name:'',business:'',email:'',phone:'',
  password:'',confirm:'',agree:false});
 const [errors,setErrors]=useState({}); const [busy,setBusy]=useState(false);
 const set=(k)=>(v)=>setF({...f,[k]:v});
 const strength=passwordStrength(f.password);

 async function submit(e){
  e.preventDefault();
  const v=validateSignup(f); setErrors(v.errors);
  if(!v.ok)return;
  setBusy(true);
  const r=await signupApi(v.value,f.password);
  setBusy(false);
  if(!r.ok){setErrors(r.errors||{form:r.message||'Account তৈরি হয়নি'});return;}
  router.push('/admin'); router.refresh();
 }
 return(<AuthShell title="Merchant Account তৈরি করুন"
  sub="Account database-এ সেভ থাকবে — যেকোনো ডিভাইস থেকে login করে ড্যাশবোর্ড ব্যবহার করুন"
  footer={<p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
   আগেই account আছে? <Link href="/login" style={{color:'#067647',fontWeight:700}}>Login করুন</Link></p>}>
  <GoogleButton label="Google দিয়ে account খুলুন"/>
  <form onSubmit={submit} noValidate>
   <Field id="su-name" label="আপনার নাম" value={f.name} error={errors.name}
    onChange={e=>set('name')(e.target.value)} placeholder="যেমন: Md Hasan Mahmud"
    autoComplete="name" maxLength={60}/>
   <Field id="su-business" label="ব্যবসা / প্রতিষ্ঠানের নাম" value={f.business}
    error={errors.business} onChange={e=>set('business')(e.target.value)}
    placeholder="যেমন: BMC Marketing Fest" autoComplete="organization" maxLength={80}/>
   <Field id="su-email" label="Email" type="email" value={f.email} error={errors.email}
    onChange={e=>set('email')(e.target.value)} placeholder="you@example.com"
    autoComplete="email"/>
   <Field id="su-phone" label="মোবাইল নম্বর (ঐচ্ছিক)" type="tel" value={f.phone}
    error={errors.phone} onChange={e=>set('phone')(e.target.value)}
    placeholder="01XXXXXXXXX" autoComplete="tel" inputMode="tel"/>
   <PasswordField id="su-password" label="Password" value={f.password}
    onChange={set('password')} error={errors.password} autoComplete="new-password"/>
   {f.password&&<div className="strength" aria-live="polite">
    <div className="strength-bar" role="progressbar" aria-valuemin={0}
     aria-valuemax={5} aria-valuenow={strength.score} aria-label="Password strength">
     <i style={{width:(strength.score/5*100)+'%',
      background:['#b42318','#dc6803','#dc6803','#0a9d58','#067647','#067647'][strength.score]}}/></div>
    <small>Password শক্তি: <b>{strength.label}</b> — কমপক্ষে ৮ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যা দিন</small>
   </div>}
   <PasswordField id="su-confirm" label="Password আবার দিন" value={f.confirm}
    onChange={set('confirm')} error={errors.confirm} autoComplete="new-password"/>
   <label htmlFor="su-agree" style={{display:'flex',gap:8,alignItems:'flex-start',fontWeight:500,fontSize:14}}>
    <input id="su-agree" type="checkbox" checked={f.agree}
     onChange={e=>set('agree')(e.target.checked)}
     style={{width:'auto',margin:'3px 0 0'}} aria-invalid={!!errors.agree}/>
    <span>আমি সম্মত — account database-এ সংরক্ষিত থাকবে (password hash আকারে, plain text-এ নয়)।</span>
   </label>
   {errors.form&&<p className="field-error" role="alert">{errors.form}</p>}
   {errors.agree&&<p className="field-error" role="alert">{errors.agree}</p>}
   <button type="submit" className="btn" style={{width:'100%',marginTop:14}} disabled={busy}>
    {busy?'Account তৈরি হচ্ছে…':'Sign Up করে ড্যাশবোর্ডে যান'}</button>
  </form>
 </AuthShell>);
}
