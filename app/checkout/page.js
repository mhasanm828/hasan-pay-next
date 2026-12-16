'use client';
import {useEffect,useMemo,useState,Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {Icon,Logo,MethodIcon} from '../components/ui';
import {parseAmount,parseTrxId,parseOrderId} from '../../lib/payments';
import {CATEGORIES,instructionSteps} from '../../lib/options';
import {fetchOptions} from '../components/options';
import {fetchMe} from '../components/auth';

// SSLCommerz-style layout, Hasan Pay branding. TEST MODE only:
// no card number, PIN, OTP or account password is ever asked here —
// the customer pays in their own app and only enters the TrxID.
function Inner(){
 const sp=useSearchParams();
 const parsed=parseAmount(sp.get('amount')??500);
 const amount=parsed.ok?parsed.value:500;
 const order=parseOrderId(sp.get('orderId')||sp.get('order'));
 const [returnUrl,setReturnUrl]=useState(sp.get('returnUrl')||sp.get('return_url')||'');
 const [support,setSupport]=useState('');
 const cancelUrl=sp.get('cancelUrl')||sp.get('cancel_url')||'';
 const merchantParam=sp.get('merchant')||'';
 const customer={customerName:sp.get('name')||'',customerPhone:sp.get('phone')||'',
  customerEmail:sp.get('email')||''};
 const [options,setOptions]=useState([]);
 const [merchant,setMerchant]=useState('Marketing Fest (Demo)');
 const [tab,setTab]=useState('mobile');
 const [method,setMethod]=useState(null);
 const [trxid,setTrxid]=useState('');
 const [msg,setMsg]=useState(null);
 const [busy,setBusy]=useState(false);

 useEffect(()=>{(async()=>{
  const {options:all}=await fetchOptions();
  const enabled=all.filter(o=>o.enabled);
  setOptions(enabled);
  const first=enabled.find(o=>o.category==='mobile')||enabled[0];
  if(first){setMethod(first);setTab(first.category);}
  try{const r=await fetch('/api/settings',{cache:'no-store'});
   const d=await r.json();
   if(merchantParam)setMerchant(merchantParam);
   else if(d.settings?.merchantName)setMerchant(d.settings.merchantName);
   if(d.settings?.defaultReturnUrl&&!returnUrl)setReturnUrl(d.settings.defaultReturnUrl);
   const sup=[d.settings?.supportPhone,d.settings?.supportEmail].filter(Boolean).join(' · ');
   if(sup)setSupport(sup);}catch{}
  const {user}=await fetchMe();
  if(!merchantParam&&user?.business&&!user.isDemo)setMerchant(user.business);
 })();},[]);

 const inTab=useMemo(()=>options.filter(o=>o.category===tab),[options,tab]);
 const trxCheck=parseTrxId(trxid);

 async function pay(){
  if(!method){setMsg({ok:false,text:'আগে পেমেন্ট মেথড বেছে নিন'});return;}
  if(!trxCheck.ok){setMsg({ok:false,text:trxCheck.error});return;}
  setBusy(true);setMsg(null);
  try{
   const r=await fetch('/api/checkout/submit',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({amount,method:method.name,trxid:trxCheck.value,
     orderId:order,returnUrl,...customer})});
   const d=await r.json();
   if(r.ok&&d.redirectUrl){
    setMsg({ok:true,text:d.message+' মূল ওয়েবসাইটে ফিরিয়ে নেওয়া হচ্ছে…'});
    setTimeout(()=>{window.location.href=d.redirectUrl;},1200);
    return;
   }
   setMsg({ok:r.ok,text:d.message});
  }catch{setMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন।'});}
  setBusy(false);
 }

 if(msg?.ok)return(<main id="main" className="center-page">
  <div className="card" style={{width:'100%',maxWidth:520}}>
   <div className="success" role="status">
    <div className="tick"><Icon n="check" size={36}/></div>
    <h2 style={{margin:'0 0 8px'}}>পেমেন্ট জমা হয়েছে — Pending</h2>
    <p style={{color:'#5b6b7c'}}>{msg.text}</p>
    <p>Order <code>{order}</code> · {method?.name} · <b>৳{amount.toLocaleString()}</b></p>
    <p style={{color:'#5b6b7c'}}>অপেক্ষা করুন — মূল ওয়েবসাইট verify করে
     registration confirm করে জানিয়ে দেবে।</p>
    {returnUrl?<a className="btn" href={returnUrl}>মূল ওয়েবসাইটে ফিরুন</a>
     :<Link className="btn" href="/">হোমে ফিরুন</Link>}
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
     <p>নিজের অ্যাপে পেমেন্ট করে TrxID জমা দিন — verify করে জানানো হবে।</p>
    </div>
    {(()=>{const qr=options.find(o=>o.id==='banglaqr');
      return qr?.qrImage?(<>
       {/* eslint-disable-next-line @next/next/no-img-element */}
       <img src={qr.qrImage} alt="Bangla QR" width={92} height={92}
        style={{borderRadius:10,background:'#fff',objectFit:'contain'}}/>
       <small>Bangla QR<br/>scan করুন</small></>):(<>
       <div className="demo-qr" aria-hidden="true">
        {Array.from({length:49},(_,i)=><i key={i} className={(i*7+i*i)%3?'on':''}/>)}
       </div>
       <small>Demo QR placeholder<br/>আসল QR শীঘ্রই</small></>);})()}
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
       <MethodIcon option={o}/>
       <b style={{color:o.color}}>{o.name}</b>
       {method?.id===o.id&&<span className="pay-check" aria-hidden="true">✓</span>}
      </button>))}
    </div>)}

   {method&&<div className="pay-verify">
    <p style={{margin:'0 0 6px'}}><b style={{color:method.color}}>{method.name}</b>-এ
     পেমেন্ট করার ধাপসমূহ:</p>
    {(method.id==='banglaqr'||/qr/i.test(method.name))&&(
     <div style={{textAlign:'center',margin:'4px 0 12px'}}>
      {method.qrImage?(<>
       {/* eslint-disable-next-line @next/next/no-img-element */}
       <img src={method.qrImage} alt="Bangla QR code" width={220} height={220}
        style={{border:'1px solid #d7e0ea',borderRadius:16,background:'#fff',objectFit:'contain'}}/>
       <p style={{margin:'6px 0 0',fontWeight:700}}>Bangla QR scan করে পেমেন্ট করুন</p></>)
      :(<div className="empty"><b>Demo QR placeholder</b><br/>
        আসল Bangla QR শীঘ্রই বসানো হবে — এখন scan করবেন না।</div>)}
     </div>)}
    <ol style={{margin:'0 0 12px',paddingLeft:22,lineHeight:1.7}}>
     {instructionSteps(method,{amount,orderId:order}).map((step,i)=>(
      <li key={i}>{step}</li>))}
    </ol>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
     {method.account&&<button type="button" className="btn ghost sm"
       onClick={()=>navigator.clipboard?.writeText(method.account)}>
       নম্বর Copy: {method.account}</button>}
     <button type="button" className="btn ghost sm"
       onClick={()=>navigator.clipboard?.writeText(String(amount))}>
       Amount Copy: ৳{amount.toLocaleString()}</button>
     <button type="button" className="btn ghost sm"
       onClick={()=>navigator.clipboard?.writeText(order)}>
       Reference Copy: {order}</button>
    </div>
    <p style={{margin:'0 0 10px'}}><small style={{color:'#5b6b7c'}}>
     ⚠️ PIN/OTP শুধু নিজের app-এ দেবেন — Hasan Pay কখনো PIN/OTP চায় না।
     Test TrxID: <code>DEMO1234</code> অথবা <code>TEST</code> দিয়ে শুরু
     যেকোনো 8–16 অক্ষরের কোড</small></p>
    <label htmlFor="trxid">Transaction ID (TrxID)</label>
    <input id="trxid" value={trxid}
     onChange={e=>{setTrxid(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));setMsg(null);}}
     placeholder="e.g. DEMO1234" autoComplete="off" maxLength={16}
     aria-invalid={trxid.length>0&&!trxCheck.ok}/>
    {trxid.length>0&&!trxCheck.ok&&<p className="field-error">{trxCheck.error}</p>}
   </div>}

   {msg&&!msg.ok&&<p role="alert" style={{fontWeight:700,color:'#b42318'}}>{msg.text}</p>}

   <div className="pay-foot">
    {cancelUrl?<a className="btn ghost" href={cancelUrl}>Cancel</a>:returnUrl?<a className="btn ghost" href={returnUrl}>Cancel</a>:<Link className="btn ghost" href="/">Cancel</Link>}
    <button type="button" className="btn pay-btn" onClick={pay}
     disabled={busy||!method||!trxCheck.ok} aria-busy={busy}>
     <Icon n="shield" size={18}/>
     {busy?'জমা হচ্ছে…':`Submit ৳${amount.toLocaleString()}`}</button>
   </div>
   <p className="pay-terms">Pay চাপলে আপনি Hasan Pay-এর test-mode শর্তে সম্মত হচ্ছেন।
    এটি ডেমো checkout — আসল লেনদেনের জন্য merchant API / লাইসেন্সপ্রাপ্ত গেটওয়ে লাগবে।
    Secured by Hasan Pay (test).{support&&<> সাহায্য: <b>{support}</b></>}</p>
  </div>
 </main>);
}
export default function Checkout(){return <Suspense><Inner/></Suspense>}
