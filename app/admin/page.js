'use client';
import {useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {fetchMe,logoutApi} from '../components/auth';
import OptionsManager from '../components/OptionsManager';
import {fetchOptions} from '../components/options';
import Link from 'next/link';
import {Icon,Logo,METHOD_COLOR} from '../components/ui';
import {parseAmount,isValidHttpsUrl} from '../../lib/payments';

const MENU=[
 ['dashboard','grid','Dashboard'],['transactions','swap','Transactions'],
 ['links','link','Payment Links'],['invoices','doc','Invoices'],
 ['gateways','plug','Payment Options'],['brands','tag','Brands'],
 ['customers','users','Customers'],['reports','chart','Reports'],
 ['settings','gear','Settings'],
];
const TITLES={dashboard:'আজকের পেমেন্টের সারসংক্ষেপ',transactions:'সব লেনদেন এক জায়গায়',
 links:'লিংক বানিয়ে পেমেন্ট নিন',invoices:'ইনভয়েস ও পেমেন্ট ট্র্যাকিং',
 gateways:'Payment option যোগ, enable বা disable করুন',brands:'একাধিক ব্যবসার আলাদা হিসাব',
 customers:'কাস্টমার তালিকা',reports:'আয়ের রিপোর্ট',settings:'Merchant, support ও return URL সেটিংস'};

export default function Admin(){
 const router=useRouter();
 const [user,setUser]=useState(null); const [authChecked,setAuthChecked]=useState(false);
 useEffect(()=>{(async()=>{
   const {user:u,mode}=await fetchMe();
   if(!u){router.replace('/login?next=/admin');return;}
   setUser(u); setDbMode(mode);
   const o=await fetchOptions(); setPayOptions(o.options); setDbMode(o.mode);
   try{const sr=await fetch('/api/settings',{cache:'no-store'});
    const sd=await sr.json(); if(sd.settings)setSite(sd.settings);}catch{}
   try{const r=await fetch('/api/admin/payments',{cache:'no-store'});
    const d=await r.json(); if(r.ok)setPayments(d.payments||[]);}catch{}
   setAuthChecked(true);})();},[router]);
 async function markPayment(id,action){
  const r=await fetch('/api/admin/payments/'+id,{method:'PATCH',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.payment)setPayments(ps=>ps.map(x=>x.id===id?d.payment:x));
  else alert(d.message||'Status বদলানো যায়নি');
 }
 async function logout(){await logoutApi(); router.push('/login'); router.refresh();}
 const [tab,setTab]=useState('dashboard');
 const [links,setLinks]=useState([
  {name:'Marketing Fest Stall',amount:2500,url:'/checkout?amount=2500'},
  {name:'Course Fee',amount:999,url:'/checkout?amount=999'}]);
 const [payOptions,setPayOptions]=useState([]); const [dbMode,setDbMode]=useState(''); const [payments,setPayments]=useState([]);
 const [form,setForm]=useState({name:'',amount:''});
 const [query,setQuery]=useState(''); const [status,setStatus]=useState('all');
 const [copied,setCopied]=useState(''); const [formErr,setFormErr]=useState(''); const [hookMsg,setHookMsg]=useState(null);
 const [site,setSite]=useState({merchantName:'',supportPhone:'',supportEmail:'',defaultReturnUrl:''});
 async function saveSite(){
  const r=await fetch('/api/settings',{method:'PUT',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(site)});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.settings)setSite(d.settings);
  setHookMsg({ok:r.ok,text:d.message||'সেভ হয়নি'});
 }
 const paid=payments.filter(t=>t.status==='verified');
 const filtered=useMemo(()=>payments.filter(t=>
  (status==='all'||t.status===status)&&
  ([t.orderId,t.method,t.trxid,t.customerName,t.customerPhone].join(' ')
   .toLowerCase().includes(query.toLowerCase()))),[payments,query,status]);
 const current=MENU.find(m=>m[0]===tab);

 function TxTable({rows=payments.slice(0,10),title='সাম্প্রতিক Transactions',actions=false}){
  const badge=st=>st==='verified'?'paid':st==='rejected'?'failed':'pending';
  return(<div className="card"><h3 style={{marginTop:0}}>{title}</h3>
   <p style={{color:'#5b6b7c',fontSize:14,marginTop:0}}>Checkout থেকে জমা হওয়া
    পেমেন্ট (pending)। Verify/confirm মূল ওয়েবসাইটের কাজ — এখানে status
    চিহ্নিত করা ঐচ্ছিক।</p>
   <div style={{overflowX:'auto'}}><table>
    <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Method</th><th>TrxID</th><th>Status</th>{actions&&<th>Action (optional)</th>}</tr></thead>
    <tbody>{rows.map(t=>(<tr key={t.id}>
     <td><code>{t.orderId}</code></td>
     <td>{t.customerName||'—'}<br/><small style={{color:'#5b6b7c'}}>{t.customerPhone||''}</small></td>
     <td><b>৳{t.amount.toLocaleString()}</b></td>
     <td className="method" style={{color:METHOD_COLOR[t.method]}}>{t.method}</td><td>{t.trxid}</td>
     <td><span className={'badge '+badge(t.status)}>{t.status}</span></td>
     {actions&&<td><span style={{display:'flex',gap:6}}>
      {t.status!=='verified'&&<button type="button" className="btn ghost sm" onClick={()=>markPayment(t.id,'verify')}>Mark verified</button>}
      {t.status!=='rejected'&&<button type="button" className="btn ghost sm" onClick={()=>markPayment(t.id,'reject')}>Reject</button>}
     </span></td>}</tr>))}
     {rows.length===0&&<tr><td colSpan={actions?7:6}><div className="empty"><b>এখনো কোনো পেমেন্ট জমা হয়নি</b><br/>Checkout থেকে submit হলে এখানে pending হিসেবে আসবে।</div></td></tr>}
    </tbody></table></div></div>);
 }

 if(!authChecked)return(<main id="main" className="center-page">
  <p role="status">Login যাচাই হচ্ছে…</p></main>);
 return(<div className="admin-shell">
  <aside className="sidebar">
   <Logo/>
   <p className="side-sub">Admin Panel · Test Mode{dbMode==='database'?' · Database ✓':dbMode?' · Demo memory (DATABASE_URL বাকি)':''}</p>
   {MENU.map(([k,ic,l])=>(
    <button type="button" key={k} className={tab===k?'on':''} aria-current={tab===k?'page':undefined} onClick={()=>setTab(k)}>
     <Icon n={ic} size={19}/>{l}</button>))}
   <div className="side-foot">
    {user&&<div className="side-user">
     <span className="avatar" aria-hidden="true">{(user.name||'M').trim().charAt(0).toUpperCase()}</span>
     <span><b>{user.name}</b><br/><small>{user.business||user.email}</small></span>
    </div>}
    <button type="button" className="side-link" onClick={logout}><Icon n="shield" size={19}/>Log Out</button>
    <Link className="side-link" href="/"><Icon n="grid" size={19}/>Website</Link>
    <Link className="side-link" href="/checkout?amount=2500"><Icon n="card" size={19}/>Checkout Demo</Link>
   </div>
  </aside>

  <main id="main" className="main">
   <div className="topbar">
    <div><h1>{current[2]}</h1><p>{TITLES[tab]}</p></div>
    <span style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
     {user&&<span className="badge paid">{user.name}</span>}
     <span className="badge pending">Test mode — আসল টাকা নয়</span></span>
   </div>

   {tab==='dashboard'&&<>
    <div className="stat-grid">
     <div className="card stat"><div className="ic"><Icon n="wallet"/></div>
      <span>Verified আয়</span><b>৳{paid.reduce((s,t)=>s+t.amount,0).toLocaleString()}</b>
      <span className="delta">সফল পেমেন্ট থেকে</span></div>
     <div className="card stat"><div className="ic"><Icon n="check"/></div>
      <span>Verified পেমেন্ট</span><b>{paid.length}</b><span className="delta">মোট {payments.length}টির মধ্যে</span></div>
     <div className="card stat"><div className="ic"><Icon n="bolt"/></div>
      <span>Pending</span><b>{payments.filter(t=>t.status==='pending').length}</b><span className="delta">মূল সাইটের verify বাকি</span></div>
     <div className="card stat"><div className="ic"><Icon n="plug"/></div>
      <span>চালু Payment Option</span><b>{payOptions.filter(o=>o.enabled).length}</b><span className="delta">test mode</span></div>
    </div>
    <div className="card" style={{marginBottom:18}}>
     <h3 style={{marginTop:0}}>সাপ্তাহিক আয় <small style={{color:'#5b6b7c'}}>(demo)</small></h3>
     <div className="bars">{[35,55,30,70,48,88,64].map((h,i)=>
      <i key={i} className={i%3===2?'dim':''} style={{height:h+'%'}}/>)}</div>
    </div>
    <TxTable/>
   </>}

   {tab==='transactions'&&<>
    <div className="toolbar">
     <label className="sr-only" htmlFor="tx-search">Transactions খুঁজুন</label>
     <input id="tx-search" type="search" placeholder="Order, TrxID বা method খুঁজুন…" value={query} onChange={e=>setQuery(e.target.value)}/>
     <label className="sr-only" htmlFor="tx-status">Status filter</label>
     <select id="tx-status" value={status} onChange={e=>setStatus(e.target.value)}>
      <option value="all">সব status</option><option value="verified">Verified</option>
      <option value="pending">Pending</option><option value="rejected">Rejected</option>
     </select>
    </div>
    <p role="status" style={{color:'#5b6b7c',margin:'0 0 10px'}}>{filtered.length}টি লেনদেন দেখাচ্ছে</p><TxTable rows={filtered} title="Transactions" actions/>
   </>}

   {tab==='links'&&<div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',alignItems:'start'}}>
    <div className="card"><h3 style={{marginTop:0}}>নতুন Payment Link</h3>
     <label htmlFor="link-name">নাম</label>
     <input id="link-name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="যেমন: Stall Booking" maxLength={60}/>
     <label htmlFor="link-amount">Amount (৳)</label>
     <input id="link-amount" type="number" inputMode="numeric" min="1" max="500000" step="1" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="2500"/>
     {formErr&&<p className="field-error" role="alert">{formErr}</p>}
     <button type="button" className="btn" onClick={()=>{
      const a=parseAmount(form.amount);
      if(form.name.trim().length<2){setFormErr('লিংকের নাম কমপক্ষে ২ অক্ষর হতে হবে');return;}
      if(!a.ok){setFormErr(a.error);return;}
      setFormErr('');
      setLinks([{name:form.name.trim(),amount:a.value,url:'/checkout?amount='+a.value},...links]);
      setForm({name:'',amount:''});}}>Link তৈরি করুন</button>
    </div>
    <div className="card"><h3 style={{marginTop:0}}>আমার লিংকসমূহ</h3>
     <div style={{overflowX:'auto'}}><table><tbody>{links.map((l,i)=>(
      <tr key={i}><td><b>{l.name}</b><br/><small style={{color:'#5b6b7c'}}>{l.url}</small></td>
       <td><b>৳{l.amount.toLocaleString()}</b></td>
       <td><button type="button" className="btn ghost sm" onClick={async()=>{
         try{await navigator.clipboard.writeText(location.origin+l.url);setCopied(l.name);}catch{setCopied('');prompt('লিংকটি কপি করুন:',location.origin+l.url);}}}>
         {copied===l.name?'Copied ✓':'Copy'}</button></td>
       <td><Link className="btn sm" href={l.url}>Open</Link></td></tr>))}
     </tbody></table></div>
    </div>
   </div>}

   {tab==='invoices'&&<div className="card">
    <div style={{overflowX:'auto'}}><table>
     <thead><tr><th>Invoice</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
     <tbody>{[['INV-001','Demo Customer A',2500,'paid'],['INV-002','Demo Customer B',999,'pending']]
      .map(r=>(<tr key={r[0]}><td><code>{r[0]}</code></td><td>{r[1]}</td>
       <td><b>৳{r[2].toLocaleString()}</b></td>
       <td><span className={'badge '+r[3]}>{r[3]}</span></td></tr>))}</tbody>
    </table></div></div>}

   {tab==='gateways'&&<OptionsManager options={payOptions} setOptions={setPayOptions} readOnly={!!user?.isDemo}/>}

   {tab==='brands'&&<div className="card">
    <p style={{marginTop:0,color:'#5b6b7c'}}>একই প্যানেল থেকে একাধিক ব্যবসা/সাইটের পেমেন্ট আলাদা রাখুন।</p>
    <div style={{overflowX:'auto'}}><table><tbody>
     {[['BM College Fest','marketing-fest.bmcollege.site'],['NU BD','nubd.site'],['Hasan DM','—']]
      .map(r=>(<tr key={r[0]}><td><b>{r[0]}</b></td><td>{r[1]}</td>
       <td><span className="badge paid">active</span></td></tr>))}
    </tbody></table></div></div>}

   {tab==='customers'&&<div className="card">
    <p style={{marginTop:0,color:'#5b6b7c'}}>Demo customers — আসল কাস্টমার পেমেন্ট করলে এখানে আসবে।</p>
    <div style={{overflowX:'auto'}}><table><tbody>
     {[['Demo Customer A','2 payments','৳3,499'],['Demo Customer B','1 payment','৳999']]
      .map(r=>(<tr key={r[0]}><td><b>{r[0]}</b></td><td>{r[1]}</td><td>{r[2]}</td></tr>))}
    </tbody></table></div></div>}

   {tab==='reports'&&<div className="card">
    <h3 style={{marginTop:0}}>সাপ্তাহিক আয় <small style={{color:'#5b6b7c'}}>(demo)</small></h3>
    {[['শনি',40],['রবি',65],['সোম',30],['মঙ্গল',80],['বুধ',55],['বৃহঃ',90],['শুক্র',70]]
     .map(([d,v])=>(<div key={d} style={{display:'flex',alignItems:'center',gap:12,margin:'10px 0'}}>
      <span style={{width:52,fontWeight:600}}>{d}</span>
      <div style={{flex:1,background:'#edf1f5',borderRadius:8}}>
       <div style={{height:18,borderRadius:8,background:'linear-gradient(90deg,#0a9d58,#067647)',width:v+'%'}}/></div>
      <span style={{width:44,color:'#5b6b7c'}}>{v}%</span></div>))}
   </div>}

   {tab==='settings'&&<div className="card" style={{maxWidth:640}}>
    <h3 style={{marginTop:0}}>Site Settings</h3>
    <p style={{color:'#5b6b7c',marginTop:0}}>এখানে বদলালে checkout-এ সঙ্গে
     সঙ্গে দেখাবে (database বসানো থাকলে স্থায়ী)।</p>
    <label htmlFor="set-merchant">Merchant / ব্যবসার নাম (checkout-এ দেখাবে)</label>
    <input id="set-merchant" value={site.merchantName} maxLength={80}
     onChange={e=>setSite({...site,merchantName:e.target.value})}
     placeholder="যেমন: BMC Marketing Fest"/>
    <label htmlFor="set-phone">Support মোবাইল</label>
    <input id="set-phone" value={site.supportPhone} maxLength={20}
     onChange={e=>setSite({...site,supportPhone:e.target.value})}
     placeholder="01XXXXXXXXX"/>
    <label htmlFor="set-email">Support email</label>
    <input id="set-email" type="email" value={site.supportEmail} maxLength={120}
     onChange={e=>setSite({...site,supportEmail:e.target.value})}
     placeholder="support@example.com"/>
    <label htmlFor="set-return">Default Return URL (মূল ওয়েবসাইট)</label>
    <input id="set-return" type="url" value={site.defaultReturnUrl} maxLength={300}
     onChange={e=>setSite({...site,defaultReturnUrl:e.target.value})}
     placeholder="https://marketing-fest.bmcollege.site/payment-return"/>
    {hookMsg&&<p className={hookMsg.ok?'field-ok':'field-error'} role={hookMsg.ok?'status':'alert'}>{hookMsg.text}</p>}
    <button type="button" className="btn" onClick={saveSite}>Save Settings</button>
    <hr style={{border:'none',borderTop:'1px solid #e3eaf2',margin:'20px 0'}}/>
    <h3>Webhook (ঐচ্ছিক)</h3>
    <p style={{color:'#5b6b7c'}}>Webhook Vercel env দিয়ে চালু হয়:
     <code> WEBHOOK_URL</code> + <code>WEBHOOK_SECRET</code>।
     বিস্তারিত: <code>docs/MARKETING_FEST_INTEGRATION.md</code></p>
   </div>}
  </main>
 </div>);
}
