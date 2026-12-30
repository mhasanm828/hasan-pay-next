'use client';
import {useRef,useState,Suspense} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {AuthShell} from '../components/AuthShell';
import {Icon} from '../components/ui';

// The token is single-use, so it must NOT be consumed on page load:
// React double-effects, browser prefetch and email link scanners would
// burn it before the merchant sees the result. Verify only on click.
function Inner(){
 const token=useSearchParams().get('token')||'';
 const [state,setState]=useState(token?'ready':'missing'); // ready|loading|ok|error|missing
 const [msg,setMsg]=useState('');
 const busy=useRef(false);
 async function verify(){
  if(busy.current||state==='loading'||state==='ok')return;
  busy.current=true; setState('loading');
  try{
   const r=await fetch('/api/auth/verify',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
   const d=await r.json().catch(()=>({}));
   if(r.ok){setState('ok');setMsg(d.message||'Email verify হয়ে গেছে — এখন login করুন');}
   else{setState('error');setMsg(d.message||'কিছু একটা সমস্যা হয়েছে');}
  }catch{setState('error');setMsg('সার্ভারে সংযোগ হয়নি — internet check করে আবার চেষ্টা করুন');}
  finally{busy.current=false;}
 }
 const badge=(icon,bg,color)=>(
  <div aria-hidden="true" style={{width:72,height:72,borderRadius:'50%',background:bg,
   color,display:'grid',placeItems:'center',margin:'4px auto 18px'}}>
   <Icon n={icon} size={34}/></div>);
 const loginBtn=<Link href="/login" className="btn" style={{width:'100%',boxSizing:'border-box'}}>
  Login করুন</Link>;
 return(<AuthShell title="Email verification" sub="Hasan Pay merchant account"
  footer={<p style={{color:'#5b6b7c',fontSize:14,textAlign:'center'}}>
   সমস্যা হলে <Link href="/login" style={{color:'#067647',fontWeight:700}}>login</Link> করে
   admin panel থেকে verification email আবার পাঠান</p>}>
  <div style={{textAlign:'center'}}>
  {state==='ready'&&(<>
   {badge('mail','#e6f6ee','#067647')}
   <h3 style={{margin:'0 0 8px',fontSize:20}}>আর এক ধাপ বাকি</h3>
   <p style={{color:'#5b6b7c',margin:'0 0 22px',lineHeight:1.6}}>
    আপনার merchant account-এর email ঠিকানা নিশ্চিত করতে নিচের button-এ click করুন।
    Link-টি একবারই কাজ করবে।</p>
   <button type="button" className="btn" onClick={verify}
    style={{width:'100%',padding:'14px 22px',fontSize:16}}>
    <Icon n="check" size={19}/> Email verify করুন</button>
  </>)}
  {state==='loading'&&(<>
   {badge('mail','#e6f6ee','#067647')}
   <p role="status" style={{fontWeight:700,margin:'0 0 22px'}}>Verify করা হচ্ছে…</p>
   <button type="button" className="btn" disabled
    style={{width:'100%',padding:'14px 22px',fontSize:16}}>অপেক্ষা করুন…</button>
  </>)}
  {state==='ok'&&(<>
   {badge('check','#e6f6ee','#067647')}
   <h3 style={{margin:'0 0 8px',fontSize:20,color:'#067647'}}>Email verify হয়ে গেছে</h3>
   <p role="status" style={{color:'#5b6b7c',margin:'0 0 22px',lineHeight:1.6}}>{msg}</p>
   {loginBtn}
  </>)}
  {state==='error'&&(<>
   {badge('alert','#fdecea','#b42318')}
   <h3 style={{margin:'0 0 8px',fontSize:20,color:'#b42318'}}>Verify করা যায়নি</h3>
   <p role="alert" style={{color:'#5b6b7c',margin:'0 0 22px',lineHeight:1.6}}>{msg}</p>
   {loginBtn}
  </>)}
  {state==='missing'&&(<>
   {badge('alert','#fdecea','#b42318')}
   <h3 style={{margin:'0 0 8px',fontSize:20,color:'#b42318'}}>Link অসম্পূর্ণ</h3>
   <p role="alert" style={{color:'#5b6b7c',margin:'0 0 22px',lineHeight:1.6}}>
    এই link-এ verification token নেই। Email-এ পাঠানো পুরো link থেকে আবার আসুন,
    অথবা login করে admin panel থেকে নতুন verification email পাঠান।</p>
   {loginBtn}
  </>)}
  </div>
 </AuthShell>);
}
export default function VerifyEmail(){
 return(<Suspense fallback={null}><Inner/></Suspense>);
}
