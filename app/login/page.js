"use client";
import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Icon,Logo} from '../components/ui';
export default function Login(){
 const router=useRouter();
 const [id,setId]=useState(''); const [pw,setPw]=useState(''); const [err,setErr]=useState('');
 function submit(e){e.preventDefault();
  if(id.trim().length<3){setErr('Username বা email দিন (কমপক্ষে ৩ অক্ষর)');return;}
  if(pw.length<4){setErr('Password কমপক্ষে ৪ অক্ষর হতে হবে (demo)');return;}
  setErr(''); router.push('/admin');}
 return(<main id="main" className="center-page">
  <div className="login-grid">
   <div className="login-brand">
    <Logo/>
    <h2 style={{fontSize:32,lineHeight:1.25,margin:'36px 0 12px'}}>সব পেমেন্ট,<br/>এক ড্যাশবোর্ডে</h2>
    <p style={{color:'#c6d5e6'}}>bKash, Nagad, Rocket, Upay — পেমেন্ট লিংক, ইনভয়েস আর webhook automation।</p>
    <div style={{marginTop:28,display:'grid',gap:14}}>
     {[['bolt','TrxID দিলেই অটো যাচাই'],['link','এক ক্লিকে পেমেন্ট লিংক'],['shield','Signed webhook, নিরাপদ API']]
      .map(([ic,t])=>(<div key={t} style={{display:'flex',gap:12,alignItems:'center',fontWeight:600}}>
       <span style={{width:38,height:38,borderRadius:11,background:'rgba(255,255,255,.1)',display:'grid',placeItems:'center',color:'#2fd07f'}}>
        <Icon n={ic} size={19}/></span>{t}</div>))}
    </div>
    <p style={{marginTop:36}}><span className="badge pending">Test Mode</span></p>
   </div>
   <form className="login-form" onSubmit={submit} noValidate>
    <h2 style={{margin:'0 0 6px',fontSize:28}}>Welcome Back</h2>
    <p style={{color:'#5b6b7c',marginTop:0}}>Admin panel-এ ঢুকতে লগইন করুন</p>
    <label htmlFor="login-id">Username or Email</label>
    <input id="login-id" value={id} onChange={e=>setId(e.target.value)} placeholder="you@example.com" autoComplete="username" aria-invalid={!!err}/>
    <label htmlFor="login-pw">Password</label>
    <input id="login-pw" type="password" value={pw} onChange={e=>setPw(e.target.value)} placeholder="••••••••" autoComplete="current-password" aria-invalid={!!err}/>
    {err&&<p className="field-error" role="alert">{err}</p>}
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',margin:'4px 0 18px',fontSize:14}}>
     <label htmlFor="remember" style={{display:'flex',gap:8,alignItems:'center',fontWeight:500}}>
      <input id="remember" type="checkbox" style={{width:'auto',margin:0}}/>Remember me</label>
     <span style={{color:'#5b6b7c'}}>Forgot password? (demo)</span>
    </div>
    <button type="submit" className="btn" style={{width:'100%'}}>Log In (Demo)</button>
    <p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
     Demo login — যেকোনো username ও ৪+ অক্ষরের password; আসল auth পরের ধাপে বসবে। <Link href="/" style={{color:'#067647',fontWeight:700}}>ওয়েবসাইটে ফিরুন</Link></p>
   </form>
  </div>
 </main>);
}
