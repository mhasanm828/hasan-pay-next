'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Icon} from './ui';
import {Logo} from './Logo';

export function AuthShell({title,sub,children,footer}){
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
    <p style={{marginTop:36}}><span className="badge paid">Database Login</span></p>
    <p style={{color:'#9fb4c9',fontSize:13}}>Server-side login — password scrypt hash আকারে থাকে, session httpOnly cookie-তে।</p>
   </div>
   <div className="login-form">
    <h2 style={{margin:'0 0 6px',fontSize:28}}>{title}</h2>
    <p style={{color:'#5b6b7c',marginTop:0}}>{sub}</p>
    {children}
    {footer}
    <p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
     <Link href="/" style={{color:'#067647',fontWeight:700}}>← ওয়েবসাইটে ফিরুন</Link></p>
   </div>
  </div>
 </main>);
}

export function PasswordField({id,label,value,onChange,error,autoComplete,placeholder}){
 const [show,setShow]=useState(false);
 return(<>
  <label htmlFor={id}>{label}</label>
  <div className="pw-wrap">
   <input id={id} type={show?'text':'password'} value={value}
    onChange={e=>onChange(e.target.value)} placeholder={placeholder||'••••••••'}
    autoComplete={autoComplete} aria-invalid={!!error}
    aria-describedby={error?id+'-err':undefined}/>
   <button type="button" className="pw-toggle" onClick={()=>setShow(!show)}
    aria-label={show?'Password লুকান':'Password দেখুন'} aria-pressed={show}
    title={show?'Password লুকান':'Password দেখুন'}>
    <Icon n={show?'eyeOff':'eye'} size={20}/></button>
  </div>
  {error&&<p className="field-error" id={id+'-err'} role="alert">{error}</p>}
 </>);
}

export function Field({id,label,error,...props}){
 return(<>
  <label htmlFor={id}>{label}</label>
  <input id={id} aria-invalid={!!error}
   aria-describedby={error?id+'-err':undefined} {...props}/>
  {error&&<p className="field-error" id={id+'-err'} role="alert">{error}</p>}
 </>);
}
