'use client';
import {useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {fetchMe,logoutApi,cachedUser} from '../components/auth';
import OptionsManager from '../components/OptionsManager';
import {fetchOptions} from '../components/options';
import Link from 'next/link';
import {Icon,METHOD_COLOR} from '../components/ui';
import {Logo} from '../components/Logo';
import {parseAmount,isValidHttpsUrl} from '../../lib/payments';
import {normalizeOptionCategory} from '../../lib/options';

const MENU=[
 ['dashboard','grid','Dashboard'],['transactions','swap','Transactions'],
 ['links','link','Payment Links'],['invoices','doc','Invoices'],
 ['gateways','plug','Payment Options'],['brands','tag','Brands'],
 ['customers','users','Customers'],['reports','chart','Reports'],
 ['integration','link','Integration'],['settings','gear','Settings'],
];
const TITLES={dashboard:'আজকের পেমেন্টের সারসংক্ষেপ',transactions:'সব লেনদেন এক জায়গায়',
 links:'লিংক বানিয়ে পেমেন্ট নিন',invoices:'ইনভয়েস ও পেমেন্ট ট্র্যাকিং',
 gateways:'Payment option যোগ, enable বা disable করুন',brands:'একাধিক ব্যবসার আলাদা হিসাব',
 customers:'কাস্টমার তালিকা',reports:'আয়ের রিপোর্ট',integration:'অন্য ওয়েবসাইটে Hasan Pay যোগ করুন — copy-paste code',settings:'Merchant, support ও return URL সেটিংস',merchants:'Merchant approval — pending/approved/suspended'};


function Integration({gen,setGen,user}){
 const [copied,setCopied]=useState('');
 const [apiKey,setApiKey]=useState(''); const [signingKey,setSigningKey]=useState(''); const [keyBusy,setKeyBusy]=useState(false);
 const [keyMsg,setKeyMsg]=useState(null); const [hasKey,setHasKey]=useState(!!user?.hasApiKey);
 const merchantId=user?.merchantId||'';
 async function genKey(){
  setKeyBusy(true); setKeyMsg(null);
  try{
   const r=await fetch('/api/merchant/key',{method:'POST'});
   const d=await r.json().catch(()=>({}));
   if(r.ok&&d.apiKey){setApiKey(d.apiKey); setSigningKey(d.signingKey||''); setHasKey(true);
    setKeyMsg({ok:true,text:d.message});}
   else setKeyMsg({ok:false,text:d.message||'API key তৈরি হয়নি'});
  }catch{setKeyMsg({ok:false,text:'সার্ভারে সংযোগ হয়নি'});}
  setKeyBusy(false);
 }
 const origin=typeof window!=='undefined'?window.location.origin:'https://hasan-pay-next.vercel.app';
 // Link-এ merchant নাম বসানো হয় না: checkout mid দিয়ে Settings-এর
 // সর্বশেষ নাম/logo পড়ে, তাই Settings বদলালে পুরনো link-ও update হয়।
 const qs=new URLSearchParams({amount:gen.amount||'0',orderId:gen.orderId||'ORDER-1',
  mid:merchantId,returnUrl:gen.returnUrl||'',cancelUrl:gen.cancelUrl||''}).toString();
 const link=origin+'/checkout?'+qs;
 const html='<a href="'+link+'" style="display:inline-block;background:#0a9d58;color:#fff;padding:14px 28px;border-radius:12px;font-weight:700;text-decoration:none">💳 এখনই পেমেন্ট করুন — ৳'+(gen.amount||'0')+'</a>';
 const js='// Form submit-এর পর customer-কে Hasan Pay checkout-এ পাঠান\n'
  +'const amount = '+(gen.amount||'0')+'; // আপনার form থেকে নিন\n'
  +'const orderId = "'+(gen.orderId||'ORDER-1')+'"; // registration / order নম্বর\n'
  +'location.href = "'+origin+'/checkout?amount=" + amount\n'
  +'  + "&orderId=" + encodeURIComponent(orderId)\n'
  +'  + "&mid='+encodeURIComponent(merchantId)+'"\n'
  +'  + "&returnUrl='+encodeURIComponent(gen.returnUrl||'')+'"\n'
  +'  + "&cancelUrl='+encodeURIComponent(gen.cancelUrl||'')+'";';
 async function copy(text,key){try{await navigator.clipboard.writeText(text);setCopied(key);}catch{prompt('Copy করুন:',text);}}
 const F=({k,label,ph})=> (<><label htmlFor={'gen-'+k}>{label}</label>
  <input id={'gen-'+k} value={gen[k]} placeholder={ph}
   onChange={e=>setGen({...gen,[k]:e.target.value})}/></>);
 return(<>
  <div className="card" style={{marginBottom:16}}>
   <h3 style={{marginTop:0}}>আপনার Merchant ID</h3>
   <p style={{color:'#5b6b7c',marginTop:0}}>এই ID Fest site-এ বসবে — checkout link-এ
    <code> ?mid=</code> হিসেবে গেলেই customer শুধু আপনার পেমেন্ট option দেখবে।
    Fest site-এর Vercel env-এ বসান: <code>NEXT_PUBLIC_HASAN_PAY_MERCHANT_ID</code></p>
   <p style={{fontSize:30,fontWeight:800,letterSpacing:1,margin:'8px 0'}}><code>{merchantId||'—'}</code></p>
   <span style={{display:'flex',gap:8,flexWrap:'wrap'}}>
    <button type="button" className="btn" onClick={()=>copy(merchantId,'mid')}>{copied==='mid'?'Copied ✓':'Merchant ID Copy করুন'}</button>
    <button type="button" className="btn ghost" onClick={()=>copy('NEXT_PUBLIC_HASAN_PAY_MERCHANT_ID='+merchantId,'env')}>{copied==='env'?'Copied ✓':'Vercel env লাইন Copy করুন'}</button>
   </span>
   <hr style={{border:'none',borderTop:'1px solid #e3eaf2',margin:'18px 0'}}/>
   <h3 style={{marginTop:0}}>Secret API Key</h3>
   <p style={{color:'#5b6b7c',marginTop:0}}>Server-to-server integration-এর জন্য।
    Key একবারই দেখাবে — তৈরি হলেই copy করে নিরাপদ জায়গায় রাখুন।
    Regenerate করলে পুরনো key সঙ্গে সঙ্গে বাতিল হয়ে যাবে।</p>
   {apiKey&&<><code className="code-block">{apiKey}</code>
    <button type="button" className="btn" onClick={()=>copy(apiKey,'key')}>{copied==='key'?'Copied ✓':'API Key Copy করুন'}</button>
    {signingKey&&<><p style={{color:'#5b6b7c',marginBottom:4}}>Checkout signing key (signed link-এর জন্য):</p>
    <code className="code-block">{signingKey}</code></>}</>}
   {keyMsg&&<p className={keyMsg.ok?'field-ok':'field-error'} role={keyMsg.ok?'status':'alert'}>{keyMsg.text}</p>}
   <p style={{marginBottom:0}}>
    <button type="button" className="btn ghost" onClick={genKey} disabled={keyBusy} aria-busy={keyBusy}>
     {keyBusy?'তৈরি হচ্ছে…':hasKey?'API Key Regenerate করুন':'API Key Generate করুন'}</button></p>
  </div>
  <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',alignItems:'start'}}>
  <div className="card"><h3 style={{marginTop:0}}>১) তথ্য বসান</h3>
   <p style={{color:'#5b6b7c',marginTop:0}}>নিচের ঘরগুলো বদলালেই ডান পাশের link/code নিজে নিজে তৈরি হয়ে যাবে।</p>
   <F k="amount" label="Amount — কত টাকা নেবেন (৳)" ph="999"/>
   <F k="orderId" label="Order ID — registration / order নম্বর" ph="REG-1001"/>
   <p style={{color:'#5b6b7c'}}>Checkout-এ দেখানো merchant নাম ও logo আসবে
    <b> Settings</b> থেকে — এখানে আলাদা করে নাম বসাতে হবে না। Settings-এ
    নাম/logo বদলালে এই link-সহ সব পুরনো link-এও নতুন তথ্য দেখাবে।</p>
   <F k="returnUrl" label="Return URL — পেমেন্ট শেষে যেখানে ফিরবে" ph="https://example.com/payment-return"/>
   <F k="cancelUrl" label="Cancel URL — বাতিল করলে যেখানে ফিরবে" ph="https://example.com/register"/>
  </div>
  <div>
   <div className="card" style={{marginBottom:16}}><h3 style={{marginTop:0}}>২) Payment Link (সরাসরি পাঠান)</h3>
    <code className="code-block">{link}</code>
    <span style={{display:'flex',gap:8,flexWrap:'wrap'}}>
     <button type="button" className="btn" onClick={()=>copy(link,'link')}>{copied==='link'?'Copied ✓':'Link Copy করুন'}</button>
     <a className="btn ghost" href={link} target="_blank" rel="noreferrer">Checkout দেখুন</a></span>
   </div>
   <div className="card" style={{marginBottom:16}}><h3 style={{marginTop:0}}>৩) Website-এ বাটন (HTML copy-paste)</h3>
    <code className="code-block">{html}</code>
    <button type="button" className="btn" onClick={()=>copy(html,'html')}>{copied==='html'?'Copied ✓':'HTML Copy করুন'}</button>
   </div>
   <div className="card"><h3 style={{marginTop:0}}>৪) Form থেকে redirect (JavaScript)</h3>
    <p style={{color:'#5b6b7c',marginTop:0}}>Marketing Fest-এর মতো form-এর জন্য: form জমা হলে এই code customer-কে Hasan Pay-তে পাঠাবে, পেমেন্ট শেষে Return URL-এ ফিরে আসবে।</p>
    <code className="code-block">{js}</code>
    <button type="button" className="btn" onClick={()=>copy(js,'js')}>{copied==='js'?'Copied ✓':'Code Copy করুন'}</button>
   </div>
  </div>
  </div>
  <div className="card" style={{marginTop:16}}>
   <h3 style={{marginTop:0}}>৫) নিরাপদ server integration (সুপারিশকৃত)</h3>
   <p style={{color:'#5b6b7c'}}>Amount যেন customer বদলাতে না পারে, তার জন্য আপনার server থেকে
    API key দিয়ে order তৈরি করুন — amount Hasan Pay-তে সেভ থাকবে, checkout URL বদলালেও কাজ হবে না।
    Status-ও API key দিয়েই দেখুন। API key কখনো browser/public code-এ রাখবেন না।</p>
   <code className="code-block">{'// 1) Order তৈরি (আপনার server থেকে)\n'
    +'const r = await fetch("'+origin+'/api/orders", {\n'
    +'  method: "POST",\n'
    +'  headers: {"Content-Type":"application/json",\n'
    +'    Authorization: "Bearer " + process.env.HASAN_PAY_API_KEY},\n'
    +'  body: JSON.stringify({amount: 999, orderId: "REG-1001",\n'
    +'    returnUrl: "https://your-site/payment-return",\n'
    +'    customerName, customerPhone})});\n'
    +'const {checkoutUrl} = await r.json();\n'
    +'// customer-কে checkoutUrl-এ redirect করুন\n\n'
    +'// 2) Status যাচাই (আপনার server থেকে)\n'
    +'const s = await fetch("'+origin+'/api/payments/status?orderId=REG-1001",\n'
    +'  {headers: {Authorization: "Bearer " + process.env.HASAN_PAY_API_KEY}});'}</code>
   <p style={{color:'#5b6b7c'}}>বিকল্প: signed link — <code>sig = HMAC_SHA256(signingKey,
    mid|orderId|amount|returnUrl|exp)</code> বানিয়ে checkout URL-এ
    <code> &sig=...&exp=unix-seconds</code> যোগ করুন। Signing key উপরে API key
    generate করলেই পাবেন। সব ঠিক হলে Settings → Security থেকে
    "legacy unsigned checkout" বন্ধ করে দিন।</p>
  </div>
 </>);
}

export default function Admin(){
 const router=useRouter();
 const [user,setUser]=useState(null); const [authChecked,setAuthChecked]=useState(false); const [setupError,setSetupError]=useState('');
 useEffect(()=>{(async()=>{
   const cached=cachedUser();
   if(cached){setUser(cached); setAuthChecked(true);} // instant, no flash
   const {user:u,mode,setupError}=await fetchMe();
   if(setupError){setSetupError(setupError);setAuthChecked(true);return;}
   if(!u){router.replace('/login?next=/admin');return;}
   setUser(u); setDbMode(mode); setAuthChecked(true);
   // Data loads in background — panel already visible/smooth.
   fetchOptions().then(o=>{setPayOptions(o.options.map(normalizeOptionCategory)); setDbMode(o.mode);}).catch(()=>{});
   fetch('/api/settings',{cache:'no-store'}).then(r=>r.json())
    .then(sd=>{if(sd.settings)setSite(prev=>({...prev,...sd.settings}));}).catch(()=>{});
   fetch('/api/admin/payments',{cache:'no-store'}).then(async r=>{
    const d=await r.json(); if(r.ok)setPayments(d.payments||[]);}).catch(()=>{});
   fetch('/api/admin/links',{cache:'no-store'}).then(async r=>{
    const d=await r.json(); if(r.ok)setLinks(d.links||[]);}).catch(()=>{});
   fetch('/api/merchant/security',{cache:'no-store'}).then(async r=>{
    const d=await r.json(); if(r.ok&&d.security)setSec(prev=>({...prev,...d.security,webhookSecret:''}));}).catch(()=>{});
   if(u.isSuperAdmin)fetch('/api/admin/merchants',{cache:'no-store'}).then(async r=>{
    const d=await r.json(); if(r.ok)setMerchants(d.merchants||[]);}).catch(()=>{});
  })();},[router]);
 const [txMsg,setTxMsg]=useState(null); const [confirmDel,setConfirmDel]=useState(null);
 async function markPayment(id,action){
  const next={verify:'verified',reject:'rejected',pending:'pending'}[action];
  let confirmBody={action};
  if(action==='verify'){
   const t=payments.find(x=>x.id===id);
   const total=t?(t.total||t.amount):0;
   const got=prompt((t?t.method:'')+' statement-এ পাওয়া amount লিখুন (মোট ৳'+total.toLocaleString()+' পাওয়ার কথা, TrxID '+(t?t.trxid:'')+'):');
   if(got===null)return;
   confirmBody={action,confirmedAmount:Number(got),confirmedMethod:t?t.method:''};
  }
  setPayments(ps=>ps.map(x=>x.id===id?{...x,status:next}:x)); // dashboard count সঙ্গে সঙ্গে বদলাবে
  try{
   const r=await fetch('/api/admin/payments/'+id,{method:'PATCH',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(confirmBody)});
   const d=await r.json().catch(()=>({}));
   if(r.ok&&d.payment){setPayments(ps=>ps.map(x=>x.id===id?d.payment:x));
    setTxMsg({ok:true,text:d.message||'Status update হয়েছে'});}
   else throw new Error(d.message||'Status বদলানো যায়নি');
  }catch(e){setTxMsg({ok:false,text:e.message});
   try{const r=await fetch('/api/admin/payments',{cache:'no-store'});
    const d=await r.json(); if(r.ok)setPayments(d.payments||[]);}catch{}}
  setTimeout(()=>setTxMsg(null),4000);
 }
 async function deletePayment(id){
  try{
   const r=await fetch('/api/admin/payments/'+id,{method:'DELETE'});
   const d=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(d.message||'Delete করা যায়নি');
   setPayments(ps=>ps.filter(x=>x.id!==id));
   setTxMsg({ok:true,text:d.message||'Transaction মুছে গেছে'});
  }catch(e){setTxMsg({ok:false,text:e.message});}
  setConfirmDel(null); setTimeout(()=>setTxMsg(null),4000);
 }
 async function logout(){await logoutApi(); router.push('/login'); router.refresh();}
 const [tab,setTabState]=useState('dashboard');
 const setTab=(t)=>{setTabState(t);
  try{localStorage.setItem('hp-admin-tab',t);
   history.replaceState(null,'','#'+t);}catch{}};
 useEffect(()=>{ // refresh: যে page-এ ছিল সেখানেই থাকবে
  try{const h=location.hash.replace('#','');
   const saved=h||localStorage.getItem('hp-admin-tab');
   if(saved&&MENU.some(m=>m[0]===saved))setTabState(saved);}catch{}
 },[]); const [menuOpen,setMenuOpen]=useState(false);
 const [links,setLinks]=useState([]);
 const [payOptions,setPayOptions]=useState([]); const [dbMode,setDbMode]=useState(''); const [payments,setPayments]=useState([]);
 const [form,setForm]=useState({name:'',amount:''});
 const [visits,setVisits]=useState(null);
 useEffect(()=>{fetch('/api/admin/visits').then(r=>r.json()).then(d=>{if(d.ok)setVisits(d);}).catch(()=>{});},[]);
 const [query,setQuery]=useState(''); const [status,setStatus]=useState('all');
 const [copied,setCopied]=useState(''); const [formErr,setFormErr]=useState(''); const [linkBusy,setLinkBusy]=useState(false); const [hookMsg,setHookMsg]=useState(null);
 const [gen,setGen]=useState({amount:'999',orderId:'REG-1001',returnUrl:'https://marketing-fest.bmcollege.site/payment-return',cancelUrl:'https://marketing-fest.bmcollege.site/register'});
 const [site,setSite]=useState({merchantName:'',merchantLogo:'',supportPhone:'',supportEmail:'',defaultReturnUrl:'',brandColor:'',hidePoweredBy:''});
 const [sec,setSec]=useState({webhookUrl:'',webhookSecret:'',hasWebhookSecret:false,returnUrlHosts:'',allowUnsignedCheckout:false});
 const [merchants,setMerchants]=useState([]);
 const [bizName,setBizName]=useState('');
 async function saveSite(){
  const r=await fetch('/api/settings',{method:'PUT',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(site)});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.settings){setSite(prev=>({...prev,...d.settings}));
   if(d.settings.merchantName)setUser(u=>u?{...u,business:d.settings.merchantName}:u);}
  setHookMsg({ok:r.ok,text:d.message||'সেভ হয়নি'});
 }
 async function saveSecurity(){
  const r=await fetch('/api/merchant/security',{method:'PUT',
   headers:{'Content-Type':'application/json'},body:JSON.stringify(sec)});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.security)setSec(prev=>({...prev,...d.security,webhookSecret:''}));
  setHookMsg({ok:r.ok,text:d.message||'সেভ হয়নি'});
 }
 async function setMerchantStatus(id,status){
  const r=await fetch('/api/admin/merchants/'+id,{method:'PATCH',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.merchant)setMerchants(ms=>ms.map(m=>m.id===id?{...m,...d.merchant}:m));
  setTxMsg({ok:r.ok,text:d.message||'Status বদলানো যায়নি'});
  setTimeout(()=>setTxMsg(null),4000);
 }
 async function resendVerify(){
  const r=await fetch('/api/auth/verify/resend',{method:'POST'});
  const d=await r.json().catch(()=>({}));
  setTxMsg({ok:r.ok,text:d.message||'Email পাঠানো যায়নি'});
  setTimeout(()=>setTxMsg(null),5000);
 }
 const paid=payments.filter(t=>t.status==='verified');
 const week=[...Array(7)].map((_,i)=>{
  const d=new Date(); d.setDate(d.getDate()-(6-i));
  const key=d.toDateString();
  const sum=paid.filter(t=>t.createdAt&&new Date(t.createdAt).toDateString()===key)
   .reduce((a,t)=>a+(t.total||t.amount),0);
  return {day:d.toLocaleDateString('bn-BD',{weekday:'short'}),sum};
 });
 const weekMax=Math.max(1,...week.map(w=>w.sum));
 const customers=Object.values(payments.reduce((acc,t)=>{
  const k=t.customerPhone||t.customerEmail||t.customerName; if(!k)return acc;
  acc[k]=acc[k]||{name:t.customerName||k,phone:t.customerPhone||'',count:0,total:0};
  acc[k].count++; if(t.status==='verified')acc[k].total+=(t.total||t.amount); return acc;
 },{}));
 const filtered=useMemo(()=>payments.filter(t=>
  (status==='all'||t.status===status)&&
  ([t.orderId,t.method,t.trxid,t.customerName,t.customerPhone].join(' ')
   .toLowerCase().includes(query.toLowerCase()))),[payments,query,status]);
 const current=[...MENU,['merchants','users','Merchants (Admin)']].find(m=>m[0]===tab)||MENU[0];

 function TxTable({rows=payments.slice(0,10),title='সাম্প্রতিক Transactions'}){
  const badge=st=>st==='verified'?'paid':st==='rejected'?'failed':'pending';
  const label=st=>st==='verified'?'✅ Received':st==='rejected'?'❌ Failed':'⏳ Pending';
  return(<div className="card"><h3 style={{marginTop:0}}>{title}</h3>
   <p style={{color:'#5b6b7c',fontSize:14,marginTop:0}}>টাকা পেলে
    <b> ✅ Received</b>, না পেলে <b>❌ Failed</b> চাপুন — এক tap-এই
    status বদলে যাবে — ভুল হলে পরে আবার অন্য status চাপলেই বদলে যাবে। Dashboard-এর হিসাবও সঙ্গে সঙ্গে update হবে।</p>
   {rows.length===0&&<div className="empty"><b>এখনো কোনো পেমেন্ট জমা হয়নি</b><br/>Checkout থেকে submit হলে এখানে Pending হিসেবে আসবে।</div>}
   {rows.map(t=>(<div key={t.id} className="tx-card">
     <div className="tx-head">
      <span><b>৳{(t.total||t.amount).toLocaleString()}</b>{t.fee>0&&<small style={{color:'#5b6b7c'}}> (Amount ৳{t.amount.toLocaleString()} + Fee ৳{t.fee.toLocaleString()})</small>} · <span className="method" style={{color:METHOD_COLOR[t.method]}}>{t.method}</span></span>
      <span className={'badge '+badge(t.status)}>{label(t.status)}</span>
     </div>
     <div className="tx-meta">
      <span>Order: <code>{t.orderId}</code></span>
      <span>TrxID: <code>{t.trxid}</code></span>
      {t.customerName&&<span>{t.customerName}{t.customerPhone?' · '+t.customerPhone:''}</span>}
     </div>
     <div className="tx-actions" role="group" aria-label="Payment status বদলান">
      <button type="button" className={'tx-btn ok'+(t.status==='verified'?' on':'')}
       onClick={()=>markPayment(t.id,'verify')}>✅ Received</button>
      <button type="button" className={'tx-btn bad'+(t.status==='rejected'?' on':'')}
       onClick={()=>markPayment(t.id,'reject')}>❌ Failed</button>
      <button type="button" className={'tx-btn wait'+(t.status==='pending'?' on':'')}
       onClick={()=>markPayment(t.id,'pending')}>⏳ Pending</button>
     </div>
     {confirmDel===t.id
      ?<div className="tx-del-confirm" role="alert">
        <span>এই transaction মুছে ফেলবেন? ফেরত আনা যাবে না।</span>
        <button type="button" className="tx-del-yes" onClick={()=>deletePayment(t.id)}>হ্যাঁ, মুছুন</button>
        <button type="button" className="tx-del-no" onClick={()=>setConfirmDel(null)}>বাতিল</button>
       </div>
      :<button type="button" className="tx-delete" onClick={()=>setConfirmDel(t.id)}>🗑 Delete</button>}
    </div>))}
  </div>);
 }

 if(!authChecked)return(<main id="main" className="center-page" aria-busy="true">
  <div className="card state-card">
  <div className="hp-loading-logo" aria-hidden="true">Hasan<em>Pay</em></div>
  <p role="status">Admin Panel খুলছে…</p></div></main>);
 if(setupError)return(<main id="main" className="center-page">
  <div className="card" style={{width:'100%',maxWidth:560}}>
   <h1 style={{marginTop:0}}>Database সেটআপ বাকি</h1>
   <p className="field-error" role="alert">{setupError}</p>
   <ol style={{lineHeight:1.8}}>
    <li>Neon-এ (neon.tech) ফ্রি project খুলুন</li>
    <li>Connection string (DATABASE_URL) কপি করুন</li>
    <li>Vercel → Project → Settings → Environment Variables-এ বসান</li>
    <li>Redeploy করুন, তারপর Sign Up করে login করুন</li>
   </ol>
  </div></main>);
 return(<div className="admin-shell">
  <div className="mobile-bar">
   <button type="button" className="hamburger" aria-label="Menu খুলুন/বন্ধ করুন"
    aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?'✕':'☰'}</button>
   <Logo/><span className="mobile-title">{current[2]}</span>
  </div>
  {menuOpen&&<button type="button" className="drawer-overlay" aria-label="Menu বন্ধ করুন"
   onClick={()=>setMenuOpen(false)}/>}
  <aside className={'sidebar'+(menuOpen?' open':'')}>
   <Logo/>
   <p className="side-sub">Admin Panel{dbMode==='database'?' · Database ✓':''}</p>
   {[...MENU,...(user?.isSuperAdmin?[['merchants','users','Merchants (Admin)']]:[])].map(([k,ic,l])=>(
    <button type="button" key={k} className={tab===k?'on':''} aria-current={tab===k?'page':undefined} onClick={()=>{setTab(k);setMenuOpen(false);}}>
     <Icon n={ic} size={19}/>{l}</button>))}
   <div className="side-foot">
    {user&&<div className="side-user">
     <span className="avatar" aria-hidden="true">{(user.name||'M').trim().charAt(0).toUpperCase()}</span>
     <span><b>{user.name}</b><br/><small>{site.merchantName||user.business||user.email}</small></span>
    </div>}
    <button type="button" className="side-link" onClick={logout}><Icon n="shield" size={19}/>Log Out</button>
    <Link className="side-link" href="/"><Icon n="grid" size={19}/>Website</Link>
    <Link className="side-link" href="/"><Icon n="card" size={19}/>Checkout (ফর্ম থেকে আসে)</Link>
   </div>
  </aside>

  <main id="main" className="main">
   <div className="topbar">
    <div><h1>{current[2]}</h1><p>{TITLES[tab]}</p></div>
    <span style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
     {user&&<span className="badge paid">{user.name}</span>}
     <span className="badge paid">Database ✓</span></span>
   </div>

   {txMsg&&<div className={'toast '+(txMsg.ok?'ok':'bad')} role="status">{txMsg.text}</div>}
   {user&&user.status!=='approved'&&<div className="card" role="status" style={{marginBottom:16,background:'#fff8e6',border:'1px solid #f0d48a'}}>
    <b>{user.status==='suspended'?'আপনার merchant account suspended':'Merchant approval pending'}</b>
    <p style={{margin:'6px 0 0',color:'#7a5b00'}}>Approval না পাওয়া পর্যন্ত আপনার checkout live হবে না।
     ততক্ষণে payment option ও settings সাজিয়ে রাখতে পারবেন।</p></div>}
   {user&&!user.emailVerified&&<div className="card" role="status" style={{marginBottom:16,background:'#fff8e6',border:'1px solid #f0d48a'}}>
    <b>Email verify হয়নি</b>
    <p style={{margin:'6px 0 10px',color:'#7a5b00'}}>Password reset ও Google linking-এর জন্য email verification দরকার।</p>
    <button type="button" className="btn ghost sm" onClick={resendVerify}>Verification email আবার পাঠান</button></div>}
   {user&&!user.business&&<div className="card" style={{marginBottom:16}}>
    <h3 style={{marginTop:0}}>ব্যবসা / প্রতিষ্ঠানের নাম দিন</h3>
    <p style={{color:'#5b6b7c',marginTop:0}}>এই নামই checkout page-এ customer দেখবে।</p>
    <input value={bizName} onChange={e=>setBizName(e.target.value)} maxLength={80}
     placeholder="যেমন: BMC Marketing Fest" aria-label="ব্যবসার নাম"/>
    <button type="button" className="btn" style={{marginTop:10}} onClick={async()=>{
     if(bizName.trim().length<2){setTxMsg({ok:false,text:'নাম কমপক্ষে ২ অক্ষর হতে হবে'});return;}
     const r=await fetch('/api/settings',{method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({merchantName:bizName.trim()})});
     const d=await r.json().catch(()=>({}));
     if(r.ok){setUser(u=>({...u,business:bizName.trim()}));
      setSite(prev=>({...prev,merchantName:bizName.trim()}));}
     setTxMsg({ok:r.ok,text:d.message||'সেভ হয়নি'});}}>নাম সেভ করুন</button></div>}
   {tab==='dashboard'&&<>
    <div className="stat-grid">
     <div className="card stat"><div className="ic"><Icon n="wallet"/></div>
      <span>Verified আয়</span><b>৳{paid.reduce((s,t)=>s+(t.total||t.amount),0).toLocaleString()}</b>
      <span className="delta">সফল পেমেন্ট থেকে</span></div>
     <div className="card stat"><div className="ic"><Icon n="check"/></div>
      <span>Verified পেমেন্ট</span><b>{paid.length}</b><span className="delta">মোট {payments.length}টির মধ্যে</span></div>
     <div className="card stat"><div className="ic"><Icon n="grid"/></div>
      <span>আজকের Visitor</span><b>{visits?visits.today:'…'}</b>
      <span className="delta">মোট {visits?visits.total:'…'} জন · আজ checkout-এ {visits?visits.checkoutToday:'…'} জন</span></div>
     <div className="card stat"><div className="ic"><Icon n="bolt"/></div>
      <span>Pending</span><b>{payments.filter(t=>t.status==='pending').length}</b><span className="delta">মূল সাইটের verify বাকি</span></div>
     <div className="card stat"><div className="ic"><Icon n="plug"/></div>
      <span>চালু Payment Option</span><b>{payOptions.filter(o=>o.enabled).length}</b><span className="delta">checkout-এ চালু</span></div>
    </div>
    <div className="card" style={{marginBottom:18}}>
     <h3 style={{marginTop:0}}>গত ৭ দিনের verified আয়</h3>
     {paid.length===0?<div className="empty"><b>এখনো verified পেমেন্ট নেই</b><br/>পেমেন্ট verify হলে এখানে হিসাব আসবে।</div>
     :<div className="bars">{week.map((w,i)=>
      <i key={i} title={w.day+' ৳'+w.sum.toLocaleString()} style={{height:Math.max(4,w.sum/weekMax*100)+'%'}}/>)}</div>}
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
    <p role="status" style={{color:'#5b6b7c',margin:'0 0 10px'}}>{filtered.length}টি লেনদেন দেখাচ্ছে</p><TxTable rows={filtered} title="Transactions"/>
   </>}

   {tab==='links'&&<div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',alignItems:'start'}}>
    <div className="card"><h3 style={{marginTop:0}}>নতুন Payment Link</h3>
     <label htmlFor="link-name">নাম</label>
     <input id="link-name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="যেমন: Stall Booking" maxLength={60}/>
     <label htmlFor="link-amount">Amount (৳)</label>
     <input id="link-amount" type="number" inputMode="numeric" min="1" max="500000" step="1" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="2500"/>
     {formErr&&<p className="field-error" role="alert">{formErr}</p>}
     <button type="button" className="btn" disabled={linkBusy} onClick={async()=>{
      const a=parseAmount(form.amount);
      if(form.name.trim().length<2){setFormErr('লিংকের নাম কমপক্ষে ২ অক্ষর হতে হবে');return;}
      if(!a.ok){setFormErr(a.error);return;}
      setFormErr(''); setLinkBusy(true);
      try{
       const r=await fetch('/api/admin/links',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name:form.name.trim(),amount:a.value})});
       const d=await r.json().catch(()=>({}));
       if(r.ok&&d.link){setLinks(ls=>[d.link,...ls]); setForm({name:'',amount:''});}
       else setFormErr(d.message||'Link সেভ হয়নি — আবার চেষ্টা করুন');
      }catch{setFormErr('সার্ভারে সংযোগ হয়নি');}
      setLinkBusy(false);}}>{linkBusy?'সেভ হচ্ছে…':'Link তৈরি করুন (database-এ সেভ হবে)'}</button>
    </div>
    <div className="card"><h3 style={{marginTop:0}}>আমার লিংকসমূহ</h3>
     <p style={{color:'#5b6b7c',marginTop:0}}>সব link database-এ সেভ থাকে — refresh/logout-এও হারাবে না।</p>
     {links.length===0?<div className="empty"><b>এখনো কোনো payment link তৈরি হয়নি</b><br/>বাঁ পাশের ফর্ম থেকে প্রথম link তৈরি করুন — তৈরি হলেই এখানে সেভ হয়ে থাকবে।</div>
     :<div style={{overflowX:'auto'}}><table><tbody>{links.map(l=>(
      <tr key={l.id}><td><b>{l.name}</b><br/><small style={{color:'#5b6b7c',wordBreak:'break-all'}}>{l.url}</small></td>
       <td><b>৳{l.amount.toLocaleString()}</b></td>
       <td><button type="button" className="btn ghost sm" onClick={async()=>{
         try{await navigator.clipboard.writeText(location.origin+l.url);setCopied(l.id);}catch{setCopied('');prompt('লিংকটি কপি করুন:',location.origin+l.url);}}}>
         {copied===l.id?'Copied ✓':'Copy'}</button></td>
       <td><Link className="btn sm" href={l.url}>Open</Link></td>
       <td><button type="button" className="btn ghost sm" aria-label={l.name+' link মুছুন'} onClick={async()=>{
         if(!confirm(l.name+' link মুছে ফেলবেন?'))return;
         const r=await fetch('/api/admin/links/'+l.id,{method:'DELETE'});
         if(r.ok)setLinks(ls=>ls.filter(x=>x.id!==l.id));
         else setFormErr('Link মুছা যায়নি');}}>Delete</button></td></tr>))}
     </tbody></table></div>}
    </div>
   </div>}

   {tab==='invoices'&&<div className="card">
    <h3 style={{marginTop:0}}>Invoices (জমা হওয়া পেমেন্ট)</h3>
    {payments.length===0?<div className="empty"><b>এখনো কোনো invoice নেই</b><br/>Checkout থেকে পেমেন্ট জমা হলে এখানে আসবে।</div>
    :<div style={{overflowX:'auto'}}><table>
     <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th><th>Invoice</th></tr></thead>
     <tbody>{payments.map(t=>(<tr key={t.id}><td><code>{t.orderId}</code></td>
       <td>{t.customerName||'—'}</td><td><b>৳{(t.total||t.amount).toLocaleString()}</b>{t.fee>0&&<><br/><small style={{color:'#5b6b7c'}}>Amount ৳{t.amount.toLocaleString()} + Fee ৳{t.fee.toLocaleString()}</small></>}</td>
       <td><span className={'badge '+(t.status==='verified'?'paid':t.status==='rejected'?'failed':'pending')}>{t.status}</span></td>
       <td><a className="btn ghost sm" href={'/invoice/'+t.id} target="_blank" rel="noopener">Invoice দেখুন</a></td></tr>))}</tbody>
    </table></div>}</div>}

   {tab==='gateways'&&<OptionsManager options={payOptions} setOptions={setPayOptions}/>}

   {tab==='brands'&&<div className="card">
    <p style={{marginTop:0,color:'#5b6b7c'}}>আপনার ব্যবসা/প্রতিষ্ঠান (account থেকে)।</p>
    <div style={{overflowX:'auto'}}><table><tbody>
     <tr><td><b>{site.merchantName||user?.business||'—'}</b></td><td>{site.defaultReturnUrl||'Return URL সেট করা হয়নি'}</td>
      <td><span className="badge paid">active</span></td></tr>
    </tbody></table></div></div>}

   {tab==='customers'&&<div className="card">
    <p style={{marginTop:0,color:'#5b6b7c'}}>Checkout থেকে পেমেন্ট জমা দেওয়া customer-রা।</p>
    {customers.length===0?<div className="empty"><b>এখনো কোনো customer নেই</b><br/>পেমেন্ট জমা হলে এখানে আসবে।</div>
    :<div style={{overflowX:'auto'}}><table><tbody>
     {customers.map((c,i)=>(<tr key={i}><td><b>{c.name}</b><br/><small style={{color:'#5b6b7c'}}>{c.phone}</small></td>
      <td>{c.count} payments</td><td>৳{c.total.toLocaleString()}</td></tr>))}
    </tbody></table></div>}</div>}

   {tab==='reports'&&<div className="card">
    <h3 style={{marginTop:0}}>গত ৭ দিনের verified আয়</h3>
    {paid.length===0?<div className="empty"><b>এখনো verified পেমেন্ট নেই</b><br/>Report-এ আসল হিসাবই আসবে।</div>
    :week.map((w,i)=>(<div key={i} style={{display:'flex',alignItems:'center',gap:12,margin:'10px 0'}}>
      <span style={{width:64,fontWeight:600}}>{w.day}</span>
      <div style={{flex:1,background:'#edf1f5',borderRadius:8}}>
       <div style={{height:18,borderRadius:8,background:'linear-gradient(90deg,#0a9d58,#067647)',width:(w.sum/weekMax*100)+'%'}}/></div>
      <span style={{width:90,color:'#5b6b7c'}}>৳{w.sum.toLocaleString()}</span></div>))}
   </div>}

   {tab==='integration'&&<Integration gen={gen} setGen={setGen} user={user}/>}

   {tab==='merchants'&&user?.isSuperAdmin&&<div className="card">
    <h3 style={{marginTop:0}}>সব Merchant</h3>
    <p style={{color:'#5b6b7c',marginTop:0}}>Pending merchant-এর checkout live হবে না।
     Approve করার আগে ব্যবসার নাম/email যাচাই করুন — অন্য প্রতিষ্ঠানের নামে account হলে suspend করুন।</p>
    {merchants.length===0?<div className="empty"><b>Merchant তালিকা লোড হয়নি</b></div>
    :<div style={{overflowX:'auto'}}><table>
     <thead><tr><th>ব্যবসা</th><th>Email</th><th>Status</th><th>Email verify</th><th>Action</th></tr></thead>
     <tbody>{merchants.map(m=>(<tr key={m.id}>
      <td><b>{m.business||'—'}</b><br/><small style={{color:'#5b6b7c'}}>{m.name} · {m.merchantId}</small></td>
      <td>{m.email}</td>
      <td><span className={'badge '+(m.status==='approved'?'paid':m.status==='suspended'?'failed':'pending')}>{m.status}</span></td>
      <td>{m.emailVerified?'✅':'—'}</td>
      <td><span style={{display:'flex',gap:6,flexWrap:'wrap'}}>
       {m.status!=='approved'&&<button type="button" className="btn sm" onClick={()=>setMerchantStatus(m.id,'approved')}>Approve</button>}
       {m.status!=='suspended'&&<button type="button" className="btn ghost sm" onClick={()=>setMerchantStatus(m.id,'suspended')}>Suspend</button>}
       {m.status!=='pending'&&<button type="button" className="btn ghost sm" onClick={()=>setMerchantStatus(m.id,'pending')}>Pending</button>}
      </span></td></tr>))}</tbody></table></div>}
   </div>}

   {tab==='settings'&&<div className="card" style={{maxWidth:640}}>
    <h3 style={{marginTop:0}}>সাইটের সেটিংস</h3>
    <p style={{color:'#5b6b7c',marginTop:0}}>এখানে বদলালে checkout-এ সঙ্গে সঙ্গে দেখাবে এবং database-এ সেভ থাকবে।</p>
    <label htmlFor="set-merchant">আপনার ব্যবসা / ওয়েবসাইটের নাম (পেমেন্ট পেজে দেখাবে)</label>
    <input id="set-merchant" value={site.merchantName} maxLength={80}
     onChange={e=>setSite({...site,merchantName:e.target.value})}
     placeholder="যেমন: BMC Marketing Fest"/>
    <label htmlFor="set-logo">Merchant logo (checkout-এর উপরে দেখাবে — যেমন BMC Marketing Fest logo)</label>
    {site.merchantLogo&&<span style={{display:'flex',gap:10,alignItems:'center',margin:'6px 0'}}>
     <img src={site.merchantLogo} alt="Merchant logo preview" width={56} height={56}
      style={{border:'1px solid #d7e0ea',borderRadius:12,objectFit:'contain',background:'#fff'}}/>
     <button type="button" className="btn ghost sm" onClick={()=>setSite({...site,merchantLogo:''})}>Logo মুছুন</button></span>}
    <input id="set-logo" type="file" accept="image/*,.svg"
     onChange={async e=>{const f=e.target.files?.[0]; e.target.value=''; if(!f)return;
      if(f.size>3000000){setHookMsg({ok:false,text:'Logo ছবি 3MB-এর মধ্যে হতে হবে'});return;}
      const fail=()=>setHookMsg({ok:false,text:'Logo ছবিটা পড়া যায়নি — PNG বা JPG ছবি দিয়ে আবার চেষ্টা করুন'});
      try{
       // SVG: keep as-is (canvas/Image often rejects SVGs without
       // width/height, which was the "পড়া যায়নি" error).
       if(f.type==='image/svg+xml'||/\.svg$/i.test(f.name)){
        const txt=await f.text();
        const b64=btoa(unescape(encodeURIComponent(txt)));
        setSite(prev=>({...prev,merchantLogo:'data:image/svg+xml;base64,'+b64}));
        setHookMsg({ok:true,text:'Logo নেওয়া হয়েছে — নিচে Save চাপুন'}); return;
       }
       let bmp=null;
       try{ bmp=await createImageBitmap(f); }catch{ bmp=null; }
       const draw=(src,w,h)=>{const sc=Math.min(1,256/Math.max(w,h));
        const c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(w*sc)); c.height=Math.max(1,Math.round(h*sc));
        c.getContext('2d').drawImage(src,0,0,c.width,c.height);
        setSite(prev=>({...prev,merchantLogo:c.toDataURL('image/png')}));
        setHookMsg({ok:true,text:'Logo নেওয়া হয়েছে — নিচে Save চাপুন'});};
       if(bmp){ draw(bmp,bmp.width,bmp.height); bmp.close?.(); return; }
       const dataUrl=await new Promise((res,rej)=>{const r=new FileReader();
        r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(f);});
       const img=new Image();
       img.onload=()=>draw(img,img.naturalWidth||img.width,img.naturalHeight||img.height);
       img.onerror=fail; img.src=dataUrl;
      }catch{ fail(); }}}/>
    <small style={{color:'#5b6b7c'}}>Logo upload করে নিচের Save চাপুন — checkout header-এ merchant logo+নাম দেখাবে, Hasan Pay শুধু নিচে ছোট 'Powered by' থাকবে।</small>
    <label htmlFor="set-phone">সাহায্যের জন্য মোবাইল নম্বর (customer দেখবে)</label>
    <input id="set-phone" value={site.supportPhone} maxLength={20}
     onChange={e=>setSite({...site,supportPhone:e.target.value})}
     placeholder="01XXXXXXXXX"/>
    <label htmlFor="set-email">সাহায্যের জন্য ইমেইল</label>
    <input id="set-email" type="email" value={site.supportEmail} maxLength={120}
     onChange={e=>setSite({...site,supportEmail:e.target.value})}
     placeholder="support@example.com"/>
    <label htmlFor="set-brand">Checkout brand color (আপনার প্রতিষ্ঠানের রং — checkout-এ prominent দেখাবে)</label>
    <input id="set-brand" type="color" value={/^#[0-9a-fA-F]{6}$/.test(site.brandColor)?site.brandColor:'#067647'}
     onChange={e=>setSite({...site,brandColor:e.target.value})}
     style={{height:44,padding:4}}/>
    <label htmlFor="set-powered" style={{display:'flex',gap:8,alignItems:'center',fontWeight:500}}>
     <input id="set-powered" type="checkbox" checked={site.hidePoweredBy==='1'}
      onChange={e=>setSite({...site,hidePoweredBy:e.target.checked?'1':''})}
      style={{width:'auto',margin:0}}/>
     Checkout-এ "Powered by Hasan Pay" লেখা লুকান (checkout পুরোপুরি আপনার প্রতিষ্ঠানের মনে হবে)</label>
    <label htmlFor="set-return">পেমেন্ট শেষে customer যেখানে ফিরবে (আপনার মূল ওয়েবসাইটের লিংক)</label>
    <input id="set-return" type="url" value={site.defaultReturnUrl} maxLength={300}
     onChange={e=>setSite({...site,defaultReturnUrl:e.target.value})}
     placeholder="https://marketing-fest.bmcollege.site/payment-return"/>
    {hookMsg&&<p className={hookMsg.ok?'field-ok':'field-error'} role={hookMsg.ok?'status':'alert'}>{hookMsg.text}</p>}
    <button type="button" className="btn" onClick={saveSite}>সেটিংস সেভ করুন</button>
    <hr style={{border:'none',borderTop:'1px solid #e3eaf2',margin:'20px 0'}}/>
    <h3>Security — Webhook ও integration</h3>
    <p style={{color:'#5b6b7c'}}>Webhook শুধু আপনার নিজের ওয়েবসাইটে যাবে (HMAC-signed)।
     Secret বসালে আর দেখানো হবে না — বদলাতে নতুন secret লিখে সেভ করুন।</p>
    <label htmlFor="sec-webhook">Webhook URL (https)</label>
    <input id="sec-webhook" type="url" value={sec.webhookUrl} maxLength={300}
     onChange={e=>setSec({...sec,webhookUrl:e.target.value})}
     placeholder="https://your-site.example/api/hasanpay-webhook"/>
    <label htmlFor="sec-secret">Webhook secret {sec.hasWebhookSecret?'(বসানো আছে — বদলাতে নতুনটা লিখুন)':''}</label>
    <input id="sec-secret" type="password" value={sec.webhookSecret} maxLength={300}
     onChange={e=>setSec({...sec,webhookSecret:e.target.value})}
     placeholder={sec.hasWebhookSecret?'••••••••':'লম্বা random secret দিন'} autoComplete="new-password"/>
    <label htmlFor="sec-hosts">Return URL host allowlist (কমা দিয়ে আলাদা করুন)</label>
    <input id="sec-hosts" value={sec.returnUrlHosts} maxLength={500}
     onChange={e=>setSec({...sec,returnUrlHosts:e.target.value})}
     placeholder="example.com, shop.example.com"/>
    <label htmlFor="sec-unsigned" style={{display:'flex',gap:8,alignItems:'flex-start',fontWeight:500}}>
     <input id="sec-unsigned" type="checkbox" checked={!!sec.allowUnsignedCheckout}
      onChange={e=>setSec({...sec,allowUnsignedCheckout:e.target.checked})}
      style={{width:'auto',margin:'3px 0 0'}}/>
     <span>Legacy unsigned checkout চালু রাখুন (ঝুঁকি: amount URL থেকে আসে, customer বদলাতে পারে।
      Signed/API order integration হয়ে গেলে এটি বন্ধ করে দিন)</span></label>
    <button type="button" className="btn" style={{marginTop:12}} onClick={saveSecurity}>Security settings সেভ করুন</button>
    <hr style={{border:'none',borderTop:'1px solid #e3eaf2',margin:'20px 0'}}/>
    <h3>Google account</h3>
    {user?.googleLinked
     ?<p style={{color:'#5b6b7c'}}>Google account link করা আছে — Google দিয়ে login করা যাবে।</p>
     :<><p style={{color:'#5b6b7c'}}>Google link করলে password ছাড়াই Google দিয়ে login করা যাবে।</p>
       <a className="btn ghost" href="/api/auth/google?link=1">Google account link করুন</a></>}
   </div>}
  </main>
 </div>);
}
