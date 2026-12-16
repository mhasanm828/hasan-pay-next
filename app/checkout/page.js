'use client';
import {useEffect,useMemo,useState,Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {Icon,MethodIcon} from '../components/ui';
import {parseAmount,parseTrxId,parseOrderId} from '../../lib/payments';
import {checkoutTabs,instructionSteps,computeFee,feeLabel,shortReference,normalizeOptionCategory} from '../../lib/options';
import {fetchOptions} from '../components/options';
import {resolveMerchantDisplay} from '../../lib/checkout';

// Hosted checkout (PipraPay model), Hasan Pay branding. No card number,
// PIN, OTP or account password is ever asked here — the customer pays in
// their own app and only enters the TrxID, then returns to the main site.
function Inner(){
 const sp=useSearchParams();
 const parsed=parseAmount(sp.get('amount'));
 const amount=parsed.ok?parsed.value:0;
 const order=parseOrderId(sp.get('orderId')||sp.get('order'));
 const [returnUrl,setReturnUrl]=useState(sp.get('returnUrl')||sp.get('return_url')||'');
 const [support,setSupport]=useState(''); const [merchantLogo,setMerchantLogo]=useState(''); const [copied,setCopied]=useState('');
 const cancelUrl=sp.get('cancelUrl')||sp.get('cancel_url')||'';
 const merchantParam=sp.get('merchant')||'';
 const mid=sp.get('mid')||sp.get('merchantId')||'';
 const customer={customerName:sp.get('name')||'',customerPhone:sp.get('phone')||'',
  customerEmail:sp.get('email')||''};
 const [options,setOptions]=useState([]);
 const [merchant,setMerchant]=useState('Hasan Pay'); // Settings থেকে আসবে — URL-এর পুরনো merchant= snapshot নয়
 const [setupError,setSetupError]=useState('');
 const [tab,setTab]=useState('mobile');
 const [method,setMethod]=useState(null);
 const [trxid,setTrxid]=useState('');
 const [msg,setMsg]=useState(null);
 const [busy,setBusy]=useState(false);
 const [pending,setPending]=useState(null); const [count,setCount]=useState(5);

 useEffect(()=>{(async()=>{
  if(!mid){
   setSetupError('Merchant ID (mid) নেই — এই পেমেন্ট link অসম্পূর্ণ। মূল ওয়েবসাইট থেকে সঠিক link-এ আবার আসুন (link-এ ?mid=HP-XXXXXXXXXX থাকতে হবে)।');
   return;
  }
  const {options:all,merchant:mInfo,error:optError}=await fetchOptions(mid);
  if(optError)setSetupError(optError);
  const enabled=all.map(normalizeOptionCategory).filter(o=>o.enabled&&(o.account||o.qrImage));
  setOptions(enabled);
  const first=enabled.find(o=>o.category==='mobile')||enabled[0];
  if(first){setMethod(first);setTab(first.category);}
  // Merchant নাম/logo/support সবসময় সর্বশেষ Settings থেকে (no-store):
  // পুরনো link-এর &merchant= snapshot বা signup-এর business নাম
  // Settings-কে override করতে পারবে না।
  try{const r=await fetch('/api/settings?mid='+encodeURIComponent(mid),{cache:'no-store'});
   const d=await r.json();
   const disp=resolveMerchantDisplay({settings:d.settings,
    business:d.merchant?.business||mInfo?.business,merchantParam});
   setMerchant(disp.name); setMerchantLogo(disp.logo); setSupport(disp.support);
   if(d.settings?.defaultReturnUrl&&!returnUrl)setReturnUrl(d.settings.defaultReturnUrl);
  }catch{const disp=resolveMerchantDisplay({business:mInfo?.business,merchantParam});
   setMerchant(disp.name);}
 })();},[]);

 useEffect(()=>{ // pending page: countdown, then back to main website
  if(!pending?.redirectUrl)return;
  setCount(5);
  const iv=setInterval(()=>setCount(c=>c-1),1000);
  const to=setTimeout(()=>{window.location.href=pending.redirectUrl;},5000);
  return ()=>{clearInterval(iv);clearTimeout(to);};
 },[pending]);
 const inTab=useMemo(()=>options.filter(o=>o.category===tab),[options,tab]);
 const calc=computeFee(amount,method||{}); // total updates on method select
 const trxCheck=parseTrxId(trxid);
 const reference=shortReference(customer.customerName,order);
 const copyText=async(t,k)=>{try{await navigator.clipboard.writeText(t);setCopied(k);setTimeout(()=>setCopied(''),2000);}catch{}};

 async function pay(){
  if(!mid){setMsg({ok:false,text:'Merchant ID (mid) নেই — মূল ওয়েবসাইটের সঠিক link থেকে আসুন'});return;}
  if(!parsed.ok||!order){setMsg({ok:false,text:'Amount ও Order ID মূল ওয়েবসাইট থেকে আসতে হবে'});return;}
  if(method&&!method.account&&!method.qrImage){setMsg({ok:false,text:'এই option-এর পেমেন্ট নম্বর/QR এখনো সেট করা হয়নি'});return;}
  if(!method){setMsg({ok:false,text:'আগে পেমেন্ট মেথড বেছে নিন'});return;}
  if(!trxCheck.ok){setMsg({ok:false,text:trxCheck.error});return;}
  setBusy(true);setMsg(null);
  try{
   const r=await fetch('/api/checkout/submit',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({amount,method:method.name,trxid:trxCheck.value,
     orderId:order,returnUrl,mid,...customer})});
   const d=await r.json();
   if(r.ok){setPending({message:d.message,redirectUrl:d.redirectUrl||'',payment:d.payment});return;}
   setMsg({ok:false,text:d.message});
  }catch{setMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন।'});}
  setBusy(false);
 }

 if(pending)return(<main id="main" className="center-page">
  <div className="card" style={{width:'100%',maxWidth:520}}>
   <div className="success" role="status">
    <div className="tick"><Icon n="check" size={36}/></div>
    <h2 style={{margin:'0 0 8px'}}>পেমেন্ট জমা হয়েছে — Pending / Review</h2>
    <p style={{color:'#5b6b7c'}}>{pending.message}</p>
    <p>Order <code>{order}</code> · {method?.name}</p>
    <p>Amount ৳{calc.amount.toLocaleString()}{calc.fee>0&&<> + Fee ৳{calc.fee.toLocaleString()}</>} = <b>Total ৳{calc.total.toLocaleString()}</b></p>
    <p style={{color:'#5b6b7c'}}>অপেক্ষা করুন — মূল ওয়েবসাইট verify করে
     registration confirm করে জানিয়ে দেবে।</p>
    {pending.redirectUrl?(<>
     <p aria-live="polite"><b>{Math.max(0,count)} সেকেন্ডে</b> মূল ওয়েবসাইটে ফিরিয়ে নেওয়া হচ্ছে…</p>
     <div style={{display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap'}}>
      <a className="btn" href={pending.redirectUrl}>এখনই মূল ওয়েবসাইটে ফিরুন</a>
      {cancelUrl&&<a className="btn ghost" href={cancelUrl}>Cancel করে ফিরুন</a>}
     </div></>)
     :returnUrl?<a className="btn" href={returnUrl}>মূল ওয়েবসাইটে ফিরুন</a>
     :<Link className="btn" href="/">হোমে ফিরুন</Link>}
   </div></div></main>);

 return(<main id="main" className="pay-page">
  <div className="pay-shell">
   <div className="pay-head">
    {merchantLogo
     ?<img src={merchantLogo} alt={merchant+' logo'} className="merchant-logo"/>
     :<span className="merchant-logo-fallback" aria-hidden="true">{merchant.trim().charAt(0).toUpperCase()||'M'}</span>}
    <div className="pay-merchant">
     <span>Merchant</span><b>{merchant}</b>
     <small>Reference: {reference||'—'}</small>
    </div>
    <div className="pay-amount"><span>Payable{calc.fee>0?' (fee সহ)':''}</span>
     <b>৳{calc.total.toLocaleString()}</b></div>
   </div>
   <p className="pay-testbar" role="note">
    এখানে কার্ড নম্বর, PIN, OTP বা password কখনো চাওয়া হয় না —
    নিজের app-এ পেমেন্ট করে শুধু TrxID জমা দিন।</p>
   {setupError&&<p className="field-error" role="alert">{setupError}</p>}
   {(!parsed.ok||!order)&&<p className="field-error" role="alert">
    Amount ও Order ID ঠিক নেই — মূল ওয়েবসাইটের ফর্ম থেকে আবার আসুন।</p>}

   {(()=>{const qr=options.find(o=>o.id==='banglaqr');
     return qr?.qrImage?(
   <div className="pay-banner" style={{flexDirection:'column',textAlign:'center',alignItems:'center'}}>
    <div>
     <b>One Tap / Bangla QR Pay</b>
     <p>নিচের QR scan করে পেমেন্ট করুন — তারপর নিচে TrxID জমা দিন।</p>
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={qr.qrImage} alt="Bangla QR code" width={240} height={240}
     style={{borderRadius:16,background:'#fff',objectFit:'contain',border:'1px solid #d7e0ea'}}/>
    <ol style={{textAlign:'left',margin:'4px 0 0',paddingLeft:22,lineHeight:1.7}}>
     <li>আপনার ব্যাংক / মোবাইল ব্যাংকিং app খুলুন, QR Scan-এ যান</li>
     <li>উপরের Bangla QR code-টি scan করুন</li>
     <li>Amount মিলিয়ে নিন: <b>৳{computeFee(amount,qr).total.toLocaleString()}</b>{computeFee(amount,qr).fee>0&&<> (Amount ৳{amount.toLocaleString()} + Fee ৳{computeFee(amount,qr).fee.toLocaleString()})</>}</li>
     <li>Reference-এ লিখুন: <b>{reference}</b></li>
     <li>নিজের app-এ নিজের PIN দিয়ে পেমেন্ট সম্পন্ন করুন</li>
     <li>নিচে Bangla QR বেছে TrxID জমা দিন</li>
    </ol>
   </div>):null;})()}

   <div className="pay-tabs" role="tablist" aria-label="পেমেন্ট ক্যাটাগরি">
    {checkoutTabs(options).map(({key:k,label,count:n,disabled})=>(
     <button type="button" role="tab" key={k} aria-selected={tab===k}
      aria-disabled={disabled} disabled={disabled}
      title={disabled?label+'-এ এখনো কোনো option চালু নেই':undefined}
      className={(tab===k?'on':'')+(disabled?' off':'')}
      onClick={()=>{if(!disabled)setTab(k);}}>
      {label}<small>{disabled?'নেই':n}</small></button>))}
   </div>

   {options.length===0?(
    <div className="empty"><b>{!mid?'Merchant ID (mid) নেই':setupError?'পেমেন্ট option লোড হয়নি':'কোনো পেমেন্ট option চালু নেই'}</b><br/>
     {setupError||'Merchant এখনো কোনো পেমেন্ট option চালু করেনি।'}<br/><br/>
     {cancelUrl?<a className="btn sm" href={cancelUrl}>মূল ওয়েবসাইটে ফিরুন</a>
      :<Link className="btn sm" href="/">হোমে ফিরুন</Link>}</div>
   ):inTab.length===0?(
    <div className="empty">এই ক্যাটাগরিতে চালু option নেই।</div>
   ):(
    <div className="pay-grid" role="radiogroup" aria-label="পেমেন্ট মেথড">
     {inTab.map(o=>(
      <button type="button" role="radio" key={o.id} aria-checked={method?.id===o.id}
       className={'pay-card'+(method?.id===o.id?' on':'')}
       style={method?.id===o.id?{borderColor:o.color,boxShadow:`0 0 0 3px ${o.color}33`}:undefined}
       onClick={()=>{setMethod(o);setMsg(null);}}>
       <MethodIcon option={o}/>
       <b style={{color:o.color}}>{o.name}</b>
       <small style={{color:'#5b6b7c'}}>{feeLabel(o)}</small>
       {method?.id===o.id&&<span className="pay-check" aria-hidden="true">✓</span>}
      </button>))}
    </div>)}

   {method&&<div className="pay-verify">
    <div aria-live="polite" style={{background:'#f6f9fc',border:'1px solid #d7e0ea',borderRadius:12,padding:'10px 14px',margin:'0 0 12px',lineHeight:1.9}}>
     <div style={{display:'flex',justifyContent:'space-between'}}><span>Amount</span><b>৳{calc.amount.toLocaleString()}</b></div>
     <div style={{display:'flex',justifyContent:'space-between'}}><span>{method.name} fee{calc.feePercent?' ('+calc.feePercent+'%)':''}{calc.feeFixed?' + ৳'+calc.feeFixed.toLocaleString():''}</span><b>৳{calc.fee.toLocaleString()}</b></div>
     <div style={{display:'flex',justifyContent:'space-between',borderTop:'1px solid #d7e0ea',fontSize:18}}><span><b>মোট দিতে হবে</b></span><b>৳{calc.total.toLocaleString()}</b></div>
    </div>
    <p style={{margin:'0 0 6px'}}><b style={{color:method.color}}>{method.name}</b>-এ
     পেমেন্ট করার ধাপসমূহ:</p>
    {(method.id==='banglaqr'||/qr/i.test(method.name))&&(
     <div style={{textAlign:'center',margin:'4px 0 12px'}}>
      {method.qrImage?(<>
       {/* eslint-disable-next-line @next/next/no-img-element */}
       <img src={method.qrImage} alt="Bangla QR code" width={220} height={220}
        style={{border:'1px solid #d7e0ea',borderRadius:16,background:'#fff',objectFit:'contain'}}/>
       <p style={{margin:'6px 0 0',fontWeight:700}}>Bangla QR scan করে পেমেন্ট করুন</p>
       <ol style={{textAlign:'left',margin:'8px auto 0',paddingLeft:22,lineHeight:1.7,maxWidth:420}}>
        <li>আপনার ব্যাংক / মোবাইল ব্যাংকিং app খুলুন, QR Scan-এ যান</li>
        <li>উপরের QR code-টি scan করুন</li>
        <li>Amount মিলিয়ে নিন: <b>৳{calc.total.toLocaleString()}</b></li>
        <li>Reference-এ লিখুন: <b>{reference}</b>, নিজের PIN দিয়ে সম্পন্ন করুন</li>
        <li>পেমেন্ট শেষে TrxID নিচে বসিয়ে Submit করুন</li>
       </ol></>)
      :(<div className="empty"><b>Bangla QR এখনো সেট করা হয়নি</b><br/>
        Admin Panel → Payment Options → Bangla QR থেকে QR ছবি বসান, অথবা অন্য method বেছে নিন।</div>)}
     </div>)}
    <ol style={{margin:'0 0 12px',paddingLeft:22,lineHeight:1.7}}>
     {instructionSteps(method,{amount:calc.total,orderId:order,reference}).map((step,i)=>(
      <li key={i}>{step}</li>))}
    </ol>
    <div className="pay-copybox" aria-label="কপি করার তথ্য">
     {method.account&&<div className="pay-copyrow">
      <span>{method.name} নম্বর<b>{method.account}</b></span>
      <button type="button" className="btn ghost sm"
       onClick={()=>copyText(method.account,'num')}>
       {copied==='num'?'Copied ✓':'Copy'}</button></div>}
     <div className="pay-copypair">
      <div className="pay-copyrow sm">
       <span>Amount{calc.fee>0?' (fee সহ)':''}<b>৳{calc.total.toLocaleString()}</b></span>
       <button type="button" className="btn ghost sm"
        onClick={()=>copyText(String(calc.total),'amt')}>
        {copied==='amt'?'✓':'Copy'}</button></div>
      {reference&&<div className="pay-copyrow sm">
       <span>Reference<b>{reference}</b></span>
       <button type="button" className="btn ghost sm"
        onClick={()=>copyText(reference,'ref')}>
        {copied==='ref'?'✓':'Copy'}</button></div>}
     </div>
    </div>
    <p style={{margin:'0 0 10px'}}><small style={{color:'#5b6b7c'}}>
     ⚠️ PIN/OTP শুধু নিজের app-এ দেবেন — Hasan Pay কখনো PIN/OTP চায় না।</small></p>
    <label htmlFor="trxid">Transaction ID (TrxID)</label>
    <input id="trxid" value={trxid}
     onChange={e=>{setTrxid(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));setMsg(null);}}
     placeholder="TrxID লিখুন" autoComplete="off" maxLength={16}
     aria-invalid={trxid.length>0&&!trxCheck.ok}/>
    {trxid.length>0&&!trxCheck.ok&&<p className="field-error">{trxCheck.error}</p>}
   </div>}

   {msg&&!msg.ok&&<p role="alert" style={{fontWeight:700,color:'#b42318'}}>{msg.text}</p>}

   <div className="pay-foot">
    {cancelUrl?<a className="btn ghost" href={cancelUrl}>Cancel</a>:returnUrl?<a className="btn ghost" href={returnUrl}>Cancel</a>:<Link className="btn ghost" href="/">Cancel</Link>}
    <button type="button" className="btn pay-btn" onClick={pay}
     disabled={busy||!method||!trxCheck.ok||!parsed.ok||!order||(!method.account&&!method.qrImage)} aria-busy={busy}>
     <Icon n="shield" size={18}/>
     {busy?'জমা হচ্ছে…':`Submit ৳${calc.total.toLocaleString()}`}</button>
   </div>
   <p className="pay-terms">Submit করলে পেমেন্ট pending হিসেবে সেভ হবে এবং
    মূল ওয়েবসাইট verify করে জানিয়ে দেবে।<br/><small>Powered by <b>Hasan Pay</b></small>
    {support&&<> সাহায্য: <b>{support}</b></>}</p>
  </div>
 </main>);
}
export default function Checkout(){return <Suspense><Inner/></Suspense>}
