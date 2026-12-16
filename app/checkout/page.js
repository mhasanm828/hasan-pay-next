'use client';
import {useState,Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {Icon,Logo} from '../components/ui';

const METHODS=[
 ['bKash','#e2136e','Send Money'],['Nagad','#e07b12','Send Money'],
 ['Rocket','#8c3494','Send Money'],['Upay','#b8860b','Send Money'],
];

function Inner(){
 const sp=useSearchParams();
 const amount=Number(sp.get('amount'))||500;
 const order=sp.get('order')||'DEMO-ORDER';
 const [method,setMethod]=useState('bKash');
 const [trxid,setTrxid]=useState('');
 const [msg,setMsg]=useState(null);
 const [busy,setBusy]=useState(false);

 async function pay(){
  setBusy(true);setMsg(null);
  try{
   const r=await fetch('/api/payments',{method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({amount,method,trxid})});
   const d=await r.json();
   setMsg({ok:r.ok,text:d.message});
  }catch{setMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি, আবার চেষ্টা করুন।'});}
  setBusy(false);
 }

 return(<div className="center-page"><div style={{width:'100%',maxWidth:880}}>
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18,flexWrap:'wrap',gap:10}}>
   <Logo dark/><span className="badge pending">Test Mode — আসল টাকা পাঠাবেন না</span>
  </div>
  <div className="checkout-grid">
   <div className="card">
    {msg?.ok?(
     <div className="success">
      <div className="tick"><Icon n="check" size={36}/></div>
      <h2 style={{margin:'0 0 8px'}}>পেমেন্ট সফল (test)</h2>
      <p style={{color:'#5b6b7c'}}>{msg.text}</p>
      <p>Order <code>{order}</code> · {method} · <b>৳{amount.toLocaleString()}</b></p>
      <Link className="btn" href="/admin">Admin Panel-এ ফিরুন</Link>
     </div>
    ):(<>
     <h2 style={{marginTop:0}}>পেমেন্ট মেথড বেছে নিন</h2>
     <div className="method-grid">
      {METHODS.map(([n,c,s])=>(
       <button key={n} className="method-btn" onClick={()=>setMethod(n)}
        style={{color:c,borderColor:method===n?c:undefined,
         boxShadow:method===n?`0 0 0 3px ${c}33`:undefined}}>
        {n}<small>{s}</small></button>))}
     </div>
     <p style={{color:'#344054'}}><b>{method}</b>-এ <b>৳{amount.toLocaleString()}</b> Send Money করে
      প্রাপ্ত TrxID নিচে দিন।<br/>
      <small style={{color:'#5b6b7c'}}>Test TrxID: <code>DEMO1234</code> অথবা <code>TEST</code> দিয়ে শুরু যেকোনো কোড</small></p>
     <label>Transaction ID (TrxID)</label>
     <input value={trxid} onChange={e=>setTrxid(e.target.value.toUpperCase())}
      placeholder="e.g. DEMO1234" autoComplete="off"/>
     <button className="btn" style={{width:'100%'}} onClick={pay} disabled={busy||!trxid.trim()}>
      <Icon n="shield" size={18}/>{busy?'যাচাই হচ্ছে…':'Verify & Pay ৳'+amount.toLocaleString()}
     </button>
     {msg&&!msg.ok&&<p style={{fontWeight:700,color:'#b42318'}}>{msg.text}</p>}
    </>)}
   </div>
   <aside className="summary">
    <h3 style={{marginTop:0}}>Order Summary</h3>
    <div className="row"><span>Order</span><span>{order}</span></div>
    <div className="row"><span>Method</span><span>{method}</span></div>
    <div className="row"><span>Charge</span><span>৳0 (test)</span></div>
    <div className="row total"><span>Total</span><span>৳{amount.toLocaleString()}</span></div>
    <p style={{color:'#93a9c2',fontSize:14,marginTop:18}}>
     এটি test checkout — কোনো আসল টাকা কাটা হবে না। Production-এ merchant API দিয়ে
     সরাসরি যাচাই হবে।</p>
    <Link href="/admin" style={{color:'#2fd07f',fontWeight:700}}>← Admin Panel</Link>
   </aside>
  </div>
 </div></div>);
}
export default function Checkout(){return <Suspense><Inner/></Suspense>}
