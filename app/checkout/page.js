'use client';
import {useEffect,useMemo,useState,Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {Icon,Logo} from '../components/ui';
import {parseAmount,parseTrxId,parseOrderId} from '../../lib/payments';
import {CATEGORIES} from '../../lib/options';
import {loadOptions} from '../components/options';
import {getSession} from '../components/auth';

// SSLCommerz-style layout, Hasan Pay branding. TEST MODE only:
// no card number, PIN, OTP or account password is ever asked here —
// the customer pays in their own app and only enters the TrxID.
function Inner(){
 const sp=useSearchParams();
 const parsed=parseAmount(sp.get('amount')??500);
 const amount=parsed.ok?parsed.value:500;
 const order=parseOrderId(sp.get('order'));
 const [options,setOptions]=useState([]);
 const [merchant,setMerchant]=useState('Marketing Fest (Demo)');
 const [tab,setTab]=useState('mobile');
 const [method,setMethod]=useState(null);
 const [trxid,setTrxid]=useState('');
 const [msg,setMsg]=useState(null);
 const [busy,setBusy]=useState(false);

 useEffect(()=>{
  const enabled=loadOptions().filter(o=>o.enabled);
  setOptions(enabled);
  const first=enabled.find(o=>o.category==='mobile')||enabled[0];
  if(first){setMethod(first);setTab(first.category);}
  const s=getSession();
  if(s?.business)setMerchant(s.business);
 },[]);

 const inTab=useMemo(()=>options.filter(o=>o.category===tab),[options,tab]);
 const trxCheck=parseTrxId(trxid);

 async function pay(){
  if(!method){setMsg({ok:false,text:'আগে পেমেন্ট মেথড বেছে নিন'});return;}
  if(!trxCheck.ok){setMsg({ok:false,text:trxCheck.error});return;}
  setBusy(true);setMsg(null);
  try{
   const r=await fetch('/api/payments',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({amount,method:method.name,trxid:trxCheck.value,orderId:order})});
   const d=await r.json();
   setMsg({ok:r.ok,text:d.message});
  }catch{setMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন।'});}
  setBusy(false);
 }

 if(msg?.ok)return(<main id="main" className="center-page">
  <div className="card" style={{width:'100%',maxWidth:520}}>
   <div className="success" role="status">
    <div className="tick"><Icon n="check" size={36}/></div>
    <h2 style={{margin:'0 0 8px'}}>পেমেন্ট সফল (test)</h2>
    <p style={{color:'#5b6b7c'}}>{msg.text}</p>
    <p>Order <code>{order}</code> · {method?.name} · <b>৳{amount.toLocaleString()}</b></p>
    <Link className="btn" href="/admin">Admin Panel-এ ফিরুন</Link>
   </div></div></main>);

 return(<main id="main" className="pay-page">
  <div className="pay-shell">
   <div className="pay-head">
    <Logo dark/>
    <div className="pay-merchant">
     <span>Merchant</span><b>{merchant}</b>
     <small>Order {order}</small>
    </div>
    <div className="pay-amount"><span>Payable</span>
     <b>৳{amount.toLocaleString()}</b></div>
   </div>
   <p className="pay-testbar" role="note">
    TEST MODE — আসল টাকা পাঠাবেন না। এখানে কার্ড নম্বর, PIN, OTP বা
    password কখনো চাওয়া হয় না; শুধু TrxID যাচাই হয়।</p>
   {!parsed.ok&&<p className="field-error" role="alert">
    Amount ঠিক ছিল না — ডেমো amount ৳500 ধরা হয়েছে।</p>}

   <div className="pay-banner">
    <div>
     <b>One Tap / QR Pay</b>
     <p>নিজের অ্যাপে পেমেন্ট করে TrxID দিন — অটো যাচাই হবে (test)।</p>
    </div>
    <div className="demo-qr" aria-hidden="true">
     {Array.from({length:49},(_,i)=><i key={i} className={(i*7+i*i)%3?'on':''}/>)}
    </div>
    <small>Demo QR<br/>scan করবেন না</small>
   </div>

   <div className="pay-tabs" role="tablist" aria-label="পেমেন্ট ক্যাটাগরি">
    {CATEGORIES.map(([k,label])=>{
     const n=options.filter(o=>o.category===k).length;
     return(<button type="button" role="tab" key={k} aria-selected={tab===k}
      className={tab===k?'on':''} onClick={()=>setTab(k)} disabled={n===0}>
      {label}{n>0&&<small>{n}</small>}</button>);})}
   </div>

   {options.length===0?(
    <div className="empty"><b>কোনো পেমেন্ট option চালু নেই</b><br/>
     Admin Panel → Payment Options থেকে option enable করুন।<br/><br/>
     <Link className="btn sm" href="/admin">Admin Panel</Link></div>
   ):inTab.length===0?(
    <div className="empty">এই ক্যাটাগরিতে চালু option নেই — অন্য tab দেখুন।</div>
   ):(
    <div className="pay-grid" role="radiogroup" aria-label="পেমেন্ট মেথড">
     {inTab.map(o=>(
      <button type="button" role="radio" key={o.id} aria-checked={method?.id===o.id}
       className={'pay-card'+(method?.id===o.id?' on':'')}
       style={method?.id===o.id?{borderColor:o.color,boxShadow:`0 0 0 3px ${o.color}33`}:undefined}
       onClick={()=>{setMethod(o);setMsg(null);}}>
       <span className="pay-badge" style={{background:o.color}}>{o.initials||o.name[0]}</span>
       <b style={{color:o.color}}>{o.name}</b>
       {method?.id===o.id&&<span className="pay-check" aria-hidden="true">✓</span>}
      </button>))}
    </div>)}

   {method&&<div className="pay-verify">
    <p style={{margin:'0 0 10px'}}><b style={{color:method.color}}>{method.name}</b>-এ
     নিজের অ্যাপ থেকে <b>৳{amount.toLocaleString()}</b> পেমেন্ট করে প্রাপ্ত TrxID দিন।<br/>
     <small style={{color:'#5b6b7c'}}>Test TrxID: <code>DEMO1234</code> অথবা
     <code> TEST</code> দিয়ে শুরু যেকোনো 8–16 অক্ষরের কোড</small></p>
    <label htmlFor="trxid">Transaction ID (TrxID)</label>
    <input id="trxid" value={trxid}
     onChange={e=>{setTrxid(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));setMsg(null);}}
     placeholder="e.g. DEMO1234" autoComplete="off" maxLength={16}
     aria-invalid={trxid.length>0&&!trxCheck.ok}/>
    {trxid.length>0&&!trxCheck.ok&&<p className="field-error">{trxCheck.error}</p>}
   </div>}

   {msg&&!msg.ok&&<p role="alert" style={{fontWeight:700,color:'#b42318'}}>{msg.text}</p>}

   <div className="pay-foot">
    <Link className="btn ghost" href="/">Cancel</Link>
    <button type="button" className="btn pay-btn" onClick={pay}
     disabled={busy||!method||!trxCheck.ok} aria-busy={busy}>
     <Icon n="shield" size={18}/>
     {busy?'যাচাই হচ্ছে…':`Pay ৳${amount.toLocaleString()}`}</button>
   </div>
   <p className="pay-terms">Pay চাপলে আপনি Hasan Pay-এর test-mode শর্তে সম্মত হচ্ছেন।
    এটি ডেমো checkout — আসল লেনদেনের জন্য merchant API / লাইসেন্সপ্রাপ্ত গেটওয়ে লাগবে।
    Secured by Hasan Pay (test).</p>
  </div>
 </main>);
}
export default function Checkout(){return <Suspense><Inner/></Suspense>}
