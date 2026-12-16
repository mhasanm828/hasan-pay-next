'use client';
import {useMemo,useState} from 'react';
import {CATEGORIES,categoryLabel,validateOption,initialsOf,isOptionSetup,feeLabel} from '../../lib/options';
import {saveOptionsApi} from './options';
import {DEFAULT_OPTIONS} from '../../lib/options';
import {MethodIcon} from './ui';

// Shrink uploaded QR/icon before saving: a 500KB phone photo becomes a
// small image, so the save request stays fast on mobile internet.
async function readImage(file,onDone,onErr){
 if(file.size>5000000){onErr('ছবি 5MB-এর মধ্যে হতে হবে');return;}
 const done=(w,h,draw)=>{
  const scale=Math.min(1,1024/Math.max(w,h));
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(w*scale)); c.height=Math.max(1,Math.round(h*scale));
  const ctx=c.getContext('2d'); ctx.imageSmoothingEnabled=false; ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height);
  draw(ctx,c.width,c.height);
  onDone(c.toDataURL('image/png'));
 };
 try{
  // SVG (bank QR/logo downloads often are): read directly, no Image().
  if(file.type==='image/svg+xml'||/\.svg$/i.test(file.name)){
   const text=await file.text();
   onDone('data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(text))));
   return;
  }
  let bmp=null;
  try{ bmp=await createImageBitmap(file); }catch{ bmp=null; }
  if(bmp){ done(bmp.width,bmp.height,(ctx,w,h)=>ctx.drawImage(bmp,0,0,w,h)); return; }
  const dataUrl=await new Promise((res,rej)=>{const r=new FileReader();
   r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file);});
  const img=new Image();
  await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=dataUrl;});
  done(img.naturalWidth||img.width,img.naturalHeight||img.height,
   (ctx,w,h)=>ctx.drawImage(img,0,0,w,h));
 }catch{
  // Last resort: store the raw file as-is (small QR downloads).
  try{
   const raw=await new Promise((res,rej)=>{const r=new FileReader();
    r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file);});
   if(typeof raw==='string'&&raw.startsWith('data:image/')&&raw.length<700000){onDone(raw);return;}
  }catch{}
  onErr('ছবিটা পড়া যায়নি — screenshot নিয়ে PNG/JPG হিসেবে আবার দাও');
 }
}
export default function OptionsManager({options,setOptions}){
 const [query,setQuery]=useState(''); const [cat,setCat]=useState('all');
 const [form,setForm]=useState({id:'',name:'',category:'mobile',color:'#067647',initials:'',account:'',instructions:'',qrImage:'',iconImage:'',feePercent:'',feeFixed:''});
 const [err,setErr]=useState(''); const [msg,setMsg]=useState('');
 const shown=useMemo(()=>options.filter(o=>
  (cat==='all'||o.category===cat)&&
  o.name.toLowerCase().includes(query.toLowerCase())),[options,cat,query]);
 const enabledCount=options.filter(o=>o.enabled).length;

 const [saving,setSaving]=useState(false); const [accounts,setAccounts]=useState({}); const [fees,setFees]=useState({}); const [inline,setInline]=useState(null);
 async function update(next,note){
  if(saving)return false;
  const prev=options; setOptions(next); setSaving(true); setMsg(''); setErr('');
  try{
   const r=await saveOptionsApi(next);
   if(!r.ok){setOptions(prev); setErr(r.message||'সেভ হয়নি — আবার চেষ্টা করুন'); return false;}
   if(Array.isArray(r.options))setOptions(r.options);
   setMsg('✓ '+(note?note+' · ':'')+(r.message||'সেভ হয়েছে'));
   return true;
  }catch{setOptions(prev); setErr('সেভ হয়নি — আবার চেষ্টা করুন'); return false;}
  finally{setSaving(false);}
 }
 function toggle(o){
  if(!o.enabled&&!isOptionSetup(o)){setErr(o.name+': আগে নাম্বার/QR setup করে Save করুন, তারপর enable করা যাবে');return;}
  update(options.map(x=>x.id===o.id?{...x,enabled:!x.enabled}:x),
   o.name+(!o.enabled?' চালু হয়েছে — checkout-এ দেখাবে':' বন্ধ হয়েছে — checkout থেকে লুকানো'));
 }
 async function submit(e){
  e.preventDefault();
  if(saving)return;
  const v=validateOption(form,options);
  if(!v.ok){setErr(Object.values(v.errors)[0]);return;}
  setErr('');
  // Keep the form filled until the server confirms, so a failed/slow
  // save never looks like the typed number/QR just vanished.
  const ok=form.id
   ?await update(options.map(x=>x.id===form.id?{...x,...v.value,enabled:x.enabled}:x),
     v.value.name+' আপডেট হয়েছে')
   :await update([...options,v.value],v.value.name+' যোগ হয়েছে — checkout-এ দেখাবে');
  if(ok)setForm({id:'',name:'',category:'mobile',color:'#067647',initials:'',account:'',instructions:'',qrImage:'',iconImage:'',feePercent:'',feeFixed:''});
 }
 function edit(o){
  setForm({id:o.id,name:o.name,category:o.category,color:o.color,initials:o.initials||'',account:o.account||'',instructions:o.instructions||'',qrImage:o.qrImage||'',iconImage:o.iconImage||'',feePercent:o.feePercent||'',feeFixed:o.feeFixed||''});
  setErr(''); window.scrollTo({top:0,behavior:'smooth'});
 }
 function move(o,dir){
  const i=options.findIndex(x=>x.id===o.id), j=i+dir;
  if(j<0||j>=options.length)return;
  const next=[...options]; [next[i],next[j]]=[next[j],next[i]];
  update(next,o.name+'-এর order বদলেছে');
 }
 function remove(o){
  if(!confirm(o.name+' option মুছে ফেলবেন?'))return;
  update(options.filter(x=>x.id!==o.id),o.name+' মুছে গেছে');
 }

 return(<>
  <div className="card" style={{marginBottom:18}}>
   <h3 style={{marginTop:0}}>{form.id?'Option সম্পাদনা করুন':'নতুন Payment Option যোগ করুন'}</h3>
   <form onSubmit={submit} noValidate>
    <div className="opt-form">
     <div><label htmlFor="opt-name">নাম</label>
      <input id="opt-name" value={form.name} maxLength={40}
       onChange={e=>setForm({...form,name:e.target.value})}
       placeholder="যেমন: My Wallet"/></div>
     <div><label htmlFor="opt-cat">Category</label>
      <select id="opt-cat" value={form.category}
       onChange={e=>setForm({...form,category:e.target.value})}>
       {CATEGORIES.map(([k,l])=><option key={k} value={k}>{l}</option>)}
      </select></div>
     <div><label htmlFor="opt-color">Brand colour</label>
      <input id="opt-color" type="color" value={form.color}
       onChange={e=>setForm({...form,color:e.target.value})}
       style={{height:48,padding:6}}/></div>
     <div><label htmlFor="opt-initials">Initials (badge)</label>
      <input id="opt-initials" value={form.initials} maxLength={3}
       onChange={e=>setForm({...form,initials:e.target.value})}
       placeholder={initialsOf(form.name)||'MW'}/></div>
     <div><label htmlFor="opt-account">পেমেন্ট নম্বর (checkout-এ দেখাবে)</label>
      <input id="opt-account" value={form.account} maxLength={30}
       onChange={e=>setForm({...form,account:e.target.value})}
       placeholder={form.category==='net'?'যেমন: 1234567890123 (account নম্বর)':'যেমন: 017XXXXXXXX'}/></div>
     <div><label htmlFor="opt-fee-percent">Fee % (শতাংশ, যেমন 1.5)</label>
      <input id="opt-fee-percent" type="number" inputMode="decimal" min="0" max="100" step="0.01"
       value={form.feePercent} onChange={e=>setForm({...form,feePercent:e.target.value})}
       placeholder="0"/></div>
     <div><label htmlFor="opt-fee-fixed">Fixed fee (৳, যেমন 10)</label>
      <input id="opt-fee-fixed" type="number" inputMode="numeric" min="0" max="100000" step="1"
       value={form.feeFixed} onChange={e=>setForm({...form,feeFixed:e.target.value})}
       placeholder="0"/>
      <small style={{color:'#5b6b7c'}}>Checkout-এ customer দেখবে: Amount + Fee = Total</small></div>
     <div style={{gridColumn:'1/-1'}}><label htmlFor="opt-instructions">
      Payment instructions (প্রতি লাইনে এক ধাপ; খালি রাখলে auto ধাপ দেখাবে।
      {'{number} {amount} {reference} {method}'} লিখলে নিজে নিজে বসবে)</label>
      <textarea id="opt-instructions" value={form.instructions} rows={4} maxLength={1500}
       onChange={e=>setForm({...form,instructions:e.target.value})}
       placeholder={'bKash app খুলুন, Payment-এ যান\nনম্বর বসান: {number}\nAmount: {amount}, Reference: {reference}\nনিজের PIN দিয়ে সম্পন্ন করে TrxID এখানে দিন'}/></div>
     <div style={{gridColumn:'1/-1'}}><label htmlFor="opt-icon">
      Method icon (bKash/Nagad ইত্যাদির ছবি — image URL অথবা upload;
      খালি থাকলে brand-colour badge দেখাবে)</label>
      <input id="opt-icon" value={form.iconImage.startsWith('data:')?'':form.iconImage} maxLength={500}
       onChange={e=>setForm({...form,iconImage:e.target.value})}
       placeholder="https://…/bkash-icon.png"/>
      <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-label="Icon upload"
       onChange={e=>{const f=e.target.files?.[0]; if(!f)return;
        readImage(f,v=>setForm(prev=>({...prev,iconImage:v})),setErr);}}/>
      {form.iconImage&&<span style={{display:'flex',gap:10,alignItems:'center'}}>
       <MethodIcon option={{...form,name:form.name||'Icon'}} size={44}/>
       <button type="button" className="btn ghost sm"
        onClick={()=>setForm({...form,iconImage:''})}>Icon মুছুন</button></span>}</div>
     {form.id==='banglaqr'&&<div style={{gridColumn:'1/-1'}}><label htmlFor="opt-qr">
      QR image (Bangla QR-এর জন্য — image URL অথবা upload)</label>
      <input id="opt-qr" value={form.qrImage.startsWith('data:')?'':form.qrImage} maxLength={500}
       onChange={e=>setForm({...form,qrImage:e.target.value})}
       placeholder="https://…/bangla-qr.png"/>
      <input type="file" accept="image/*,.svg" aria-label="QR image upload"
       onChange={e=>{const f=e.target.files?.[0]; if(!f)return;
        readImage(f,v=>setForm(prev=>({...prev,qrImage:v})),setErr);}}/>
      {form.qrImage&&<span style={{display:'flex',gap:10,alignItems:'center'}}>
       {/* eslint-disable-next-line @next/next/no-img-element */}
       <img src={form.qrImage} alt="QR preview" width={72} height={72}
        style={{border:'1px solid #d7e0ea',borderRadius:10,objectFit:'contain',background:'#fff'}}/>
       <button type="button" className="btn ghost sm"
        onClick={()=>setForm({...form,qrImage:'',iconImage:''})}>QR মুছুন</button></span>}
      <small style={{color:'#5b6b7c'}}>QR বসালে checkout-এ দেখাবে; খালি থাকলে checkout-এ 'QR সেট করা হয়নি' দেখাবে।</small></div>}
     <div className="opt-preview" aria-hidden="true">
      <span className="pay-badge" style={{background:form.color}}>
       {form.initials||initialsOf(form.name)||'?'}</span>
      <b style={{color:form.color}}>{form.name||'Preview'}</b>
     </div>
    </div>
    <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
     <button type="submit" className="btn" disabled={saving}>
      {saving?'সেভ হচ্ছে…':form.id?'Save Changes':'Add Option'}</button>
     {form.id&&<button type="button" className="btn ghost"
      onClick={()=>setForm({id:'',name:'',category:'mobile',color:'#067647',initials:'',account:'',instructions:'',qrImage:'',iconImage:'',feePercent:'',feeFixed:''})}>Cancel</button>}
    </div>
   </form>
   <p style={{color:'#5b6b7c',fontSize:14,marginBottom:0}}>
    Option যোগ/চালু/বন্ধ করলেই সার্ভারে সেভ হয় — সব customer-এর checkout-এ
    সঙ্গে সঙ্গে কার্যকর এবং database-এ স্থায়ীভাবে সেভ হয়।</p>
  </div>

  <div className="card" style={{marginBottom:18}}>
   <h3 style={{marginTop:0}}>🏦 Net Banking account সহজে যোগ করুন</h3>
   <p style={{color:'#5b6b7c',marginTop:0}}>নিচের যেকোনো ব্যাংকে tap করুন — form-এ নাম/category বসে যাবে,
    শুধু account নম্বর বসিয়ে Save করুন, তারপর toggle চালু করুন। তালিকায় না থাকলে নিজে নাম লিখুন।</p>
   <span style={{display:'flex',gap:8,flexWrap:'wrap'}}>
    {['BRAC Bank','City Bank','EBL','DBBL','Dutch-Bangla Bank','Islami Bank','Pubali Bank','Sonali Bank','IFIC Bank','Bank Asia'].map(n=>{
     const ex=options.find(o=>o.name.toLowerCase()===n.toLowerCase());
     return <button type="button" key={n} className="btn ghost sm"
      onClick={()=>ex?edit(ex):setForm({id:'',name:n,category:'net',color:'#0057a8',initials:'',account:'',instructions:'',qrImage:'',iconImage:'',feePercent:'',feeFixed:''})}>
      {ex?'✏️ '+n:'＋ '+n}</button>;})}
   </span>
  </div>
  <div className="toolbar">
   <label className="sr-only" htmlFor="opt-search">Option খুঁজুন</label>
   <input id="opt-search" type="search" placeholder="Option খুঁজুন…"
    value={query} onChange={e=>setQuery(e.target.value)}/>
   <label className="sr-only" htmlFor="opt-filter">Category filter</label>
   <select id="opt-filter" value={cat} onChange={e=>setCat(e.target.value)}>
    <option value="all">সব category</option>
    {CATEGORIES.map(([k,l])=><option key={k} value={k}>{l}</option>)}
   </select>
   <button type="button" className="btn ghost sm"
    onClick={()=>{if(confirm('Default method তালিকা ফিরিয়ে আনবেন? বসানো নম্বর/QR মুছে যাবে।'))update(DEFAULT_OPTIONS.map(o=>({...o,account:'',instructions:'',qrImage:'',iconImage:'',feePercent:0,feeFixed:0})),'Default options ফিরিয়ে আনা হয়েছে');}}>
    Reset defaults</button>
  </div>
  <p role="status" style={{color:'#5b6b7c',margin:'0 0 10px'}}>
   {enabledCount}টি চালু · {options.length-enabledCount}টি বন্ধ · {shown.length}টি দেখাচ্ছে</p>

  <div className="card"><div style={{overflowX:'auto'}}><table>
   <thead><tr><th>Option</th><th>নাম্বার / Account + Fee</th><th>Status</th><th>Enable / Disable</th><th>Action</th></tr></thead>
   <tbody>{shown.map(o=>(<>
    <tr key={o.id}>
     <td><span style={{display:'flex',gap:10,alignItems:'center'}}>
      <MethodIcon option={o} size={34}/>
      <b style={{color:o.color}}>{o.name}</b>
      {o.custom&&<span className="badge pending">custom</span>}{o.account&&<small style={{color:'#5b6b7c'}}>{o.account}</small>}</span></td>
     <td><span style={{display:'flex',gap:6,minWidth:230}}>
       <input aria-label={o.name+' নাম্বার'} placeholder="নাম্বার বসান: 017XXXXXXXX"
        style={{fontSize:16,padding:'10px 12px',minWidth:150}}
        value={accounts[o.id]??o.account??''} maxLength={30}
        onChange={e=>setAccounts(a=>({...a,[o.id]:e.target.value}))}/>
       <button type="button" className="btn sm" disabled={saving}
        onClick={()=>update(options.map(x=>x.id===o.id?{...x,account:(accounts[o.id]??o.account??'').trim(),
          feePercent:fees[o.id]?.p??o.feePercent??0,feeFixed:fees[o.id]?.f??o.feeFixed??0}:x),
         o.name+'-এর নাম্বার ও fee সেভ হয়েছে')}>{saving?'…':'Save'}</button>
      </span>
      <span style={{display:'flex',gap:6,marginTop:6,minWidth:230}}>
       <input aria-label={o.name+' fee percent'} type="number" inputMode="decimal" min="0" max="100" step="0.01"
        placeholder="Fee %" style={{fontSize:16,padding:'10px 12px',minWidth:90}}
        value={fees[o.id]?.p??o.feePercent??''}
        onChange={e=>setFees(s=>({...s,[o.id]:{...s[o.id],p:e.target.value}}))}/>
       <input aria-label={o.name+' fixed fee'} type="number" inputMode="numeric" min="0" max="100000" step="1"
        placeholder="Fixed ৳" style={{fontSize:16,padding:'10px 12px',minWidth:90}}
        value={fees[o.id]?.f??o.feeFixed??''}
        onChange={e=>setFees(s=>({...s,[o.id]:{...s[o.id],f:e.target.value}}))}/>
      </span>
      <small style={{color:'#5b6b7c'}}>{categoryLabel(o.category)} · {feeLabel(o)}</small>
      {o.id==='banglaqr'&&<span style={{display:'flex',gap:8,alignItems:'center',marginTop:8,flexWrap:'wrap'}}>
       {o.qrImage?(<>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={o.qrImage} alt={o.name+' QR'} width={o.id==='banglaqr'?96:56} height={o.id==='banglaqr'?96:56}
         style={{border:'1px solid #d7e0ea',borderRadius:10,objectFit:'contain',background:'#fff'}}/>
        <small style={{color:'#067647',fontWeight:700}}>QR বসানো আছে ✓</small></>)
       :<small style={{color:'#b42318',fontWeight:700}}>{o.id==='banglaqr'?'Bangla QR এখনো বসানো হয়নি':'QR বসানো হয়নি'}</small>}
       <label className="btn ghost sm" style={{cursor:'pointer',margin:0}}>
        {o.id==='banglaqr'?'📷 Bangla QR ছবি Upload করুন':'QR ছবি Upload'}
        <input type="file" accept="image/*,.svg" className="sr-only"
         aria-label={o.name+' QR upload'} disabled={saving}
         onChange={e=>{const f=e.target.files?.[0]; e.target.value=''; if(!f)return;
          readImage(f,v=>update(options.map(x=>x.id===o.id?{...x,qrImage:v,enabled:true}:x),
           o.name+'-এর QR সেভ হয়েছে — checkout-এ দেখাবে'),setErr);}}/>
       </label>
       {o.qrImage&&<button type="button" className="btn ghost sm" disabled={saving}
        onClick={()=>update(options.map(x=>x.id===o.id?{...x,qrImage:''}:x),o.name+'-এর QR মুছে গেছে')}>QR মুছুন</button>}
      </span>}</td>
     <td><span className={'badge '+(o.enabled?'paid':'failed')}>
      {!isOptionSetup(o)?'আগে setup করুন':o.enabled?'Enabled':'Disabled'}</span></td>
     <td><button type="button" role="switch" aria-checked={o.enabled}
       aria-label={o.name+(o.enabled?' disable করুন':' enable করুন')}
       className={'toggle'+(o.enabled&&isOptionSetup(o)?' on':'')} disabled={saving||(!o.enabled&&!isOptionSetup(o))} title={!isOptionSetup(o)?'আগে setup করুন':''} onClick={()=>toggle(o)}/></td>
     <td><span style={{display:'flex',gap:6}}>
       <button type="button" className="btn ghost sm" aria-label={o.name+' উপরে'} onClick={()=>move(o,-1)}>↑</button>
       <button type="button" className="btn ghost sm" aria-label={o.name+' নিচে'} onClick={()=>move(o,1)}>↓</button>
       <button type="button" className="btn ghost sm" aria-expanded={inline?.id===o.id}
        onClick={()=>setInline(inline?.id===o.id?null:{id:o.id,name:o.name,category:o.category,account:o.account||'',instructions:o.instructions||'',feePercent:o.feePercent||'',feeFixed:o.feeFixed||''})}>
        {inline?.id===o.id?'বন্ধ করুন':'✏️ Edit'}</button>
       {o.custom&&<button type="button" className="btn ghost sm" onClick={()=>remove(o)}>Delete</button>}
      </span></td>
    </tr>
    {inline?.id===o.id&&<tr key={o.id+'-edit'}><td colSpan="5">
     <div className="opt-form">
      <div><label>নাম</label><input value={inline.name} maxLength={40}
       onChange={e=>setInline({...inline,name:e.target.value})}/></div>
      <div><label>Category</label><select value={inline.category}
       onChange={e=>setInline({...inline,category:e.target.value})}>
       {CATEGORIES.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></div>
      <div><label>নাম্বার / Account</label><input value={inline.account} maxLength={30}
       onChange={e=>setInline({...inline,account:e.target.value})}/></div>
      <div><label>Fee %</label><input type="number" inputMode="decimal" min="0" max="100" step="0.01"
       value={inline.feePercent} onChange={e=>setInline({...inline,feePercent:e.target.value})}/></div>
      <div><label>Fixed fee ৳</label><input type="number" inputMode="numeric" min="0" step="1"
       value={inline.feeFixed} onChange={e=>setInline({...inline,feeFixed:e.target.value})}/></div>
      <div style={{gridColumn:'1/-1'}}><label>Instructions (প্রতি লাইনে এক ধাপ, খালি = auto)</label>
       <textarea rows={3} maxLength={1500} value={inline.instructions}
        onChange={e=>setInline({...inline,instructions:e.target.value})}/></div>
     </div>
     <span style={{display:'flex',gap:8,flexWrap:'wrap'}}>
      <button type="button" className="btn sm" disabled={saving} onClick={async()=>{
       const v=validateOption({...o,...inline},options);
       if(!v.ok){setErr(Object.values(v.errors)[0]);return;}
       const ok=await update(options.map(x=>x.id===o.id?{...x,...v.value,enabled:x.enabled}:x),v.value.name+' আপডেট হয়েছে');
       if(ok)setInline(null);}}>{saving?'সেভ হচ্ছে…':'✓ Save'}</button>
      <button type="button" className="btn ghost sm" onClick={()=>setInline(null)}>Cancel</button>
     </span>
    </td></tr>}
    </>))}
    {shown.length===0&&<tr><td colSpan="5">
     <div className="empty"><b>কোনো option মেলেনি</b><br/>Search বা filter বদলে দেখুন।</div>
    </td></tr>}
   </tbody></table></div></div>
  {(saving||msg||err)&&<div role={err?'alert':'status'} style={{
    position:'fixed',left:'50%',bottom:22,transform:'translateX(-50%)',
    zIndex:9999,maxWidth:'min(92vw,520px)',padding:'12px 18px',borderRadius:14,
    background:err?'#b42318':saving?'#344054':'#067647',color:'#fff',
    fontWeight:700,boxShadow:'0 12px 32px rgba(0,0,0,.28)',textAlign:'center'}}>
   {saving?'সেভ হচ্ছে… একটু অপেক্ষা করুন':err||msg}</div>}
 </>);
}
