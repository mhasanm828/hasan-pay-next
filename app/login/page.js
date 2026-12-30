'use client';
import {useState,useEffect,Suspense} from 'react';
import Link from 'next/link';
import {useRouter,useSearchParams} from 'next/navigation';
import {AuthShell,Field,PasswordField} from '../components/AuthShell';
import {validateLogin} from '../../lib/auth';
import {loginApi,fetchMe,cachedUser} from '../components/auth';
import {GoogleButton,useAuthConfig} from '../components/GoogleButton';

function LoginForm(){
 const router=useRouter(); const params=useSearchParams();
 const next=params.get('next');
 const dest=next&&next.startsWith('/')&&!next.startsWith('//')?next:'/admin';
 const [email,setEmail]=useState(''); const [pw,setPw]=useState('');
 const [remember,setRemember]=useState(true);
 const [errors,setErrors]=useState({}); const [busy,setBusy]=useState(false);
 const cfg=useAuthConfig();
 const googleError={google_link_required:'এই email-এ আগেই password account আছে, কিন্তু email verify হয়নি — আগে password দিয়ে login করুন, তারপর Admin → Settings থেকে Google link করুন।',
  google_failed:'Google login হয়নি — আবার চেষ্টা করুন।',
  google_not_configured:'Google sign-in এখনো চালু হয়নি।',
  google_link_login:'Google link করতে আগে password দিয়ে login করুন।'}[params.get('error')];
 useEffect(()=>{ // login থাকলে login page নয়, সরাসরি panel
  if(cachedUser()){router.replace(dest);return;}
  fetchMe().then(({user})=>{if(user)router.replace(dest);}).catch(()=>{});
 },[]);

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
  {googleError&&<p className="field-error" role="alert">{googleError}</p>}
  <GoogleButton/>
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
    {cfg.mailEnabled
     ?<Link href="/forgot-password" style={{color:'#067647',fontWeight:600}}>Forgot password?</Link>
     :<span style={{color:'#5b6b7c'}}>Forgot password?</span>}
   </div>
   {!cfg.mailEnabled&&<p className="field-ok" role="status" style={{background:'#fff8e6',border:'1px solid #f0d48a',borderRadius:12,padding:'12px 14px',color:'#7a5b00'}}>
    Email দিয়ে password reset এখনো চালু হয়নি। Password ভুলে গেলে
    admin-এর সাথে যোগাযোগ করুন।</p>}
   <button type="submit" className="btn" style={{width:'100%'}} disabled={busy}>
    {busy?'লগইন হচ্ছে…':'Log In'}</button>
  </form>
 </AuthShell>);
}
export default function Login(){
 return(<Suspense fallback={null}><LoginForm/></Suspense>);
}
