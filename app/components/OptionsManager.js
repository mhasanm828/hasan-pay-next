'use client';
import {useMemo,useState} from 'react';
import {CATEGORIES,categoryLabel,validateOption,initialsOf} from '../../lib/options';
import {saveOptionsApi,defaultOptions} from './options';
import {MethodIcon} from './ui';

export default function OptionsManager({options,setOptions,readOnly=false}){
 const [query,setQuery]=useState(''); const [cat,setCat]=useState('all');
 const [form,setForm]=useState({id:'',name:'',category:'mobile',color:'#067647',initials:'',account:'',instructions:'',qrImage:'',iconImage:''});
 const [err,setErr]=useState(''); const [msg,setMsg]=useState('');
 const shown=useMemo(()=>options.filter(o=>
  (cat==='all'||o.category===cat)&&
  o.name.toLowerCase().includes(query.toLowerCase())),[options,cat,query]);
 const enabledCount=options.filter(o=>o.enabled).length;

 const [saving,setSaving]=useState(false);
 async function update(next,note){
  if(readOnly){setMsg('Demo account থেকে option বদলানো যায় না — নিজের account দিয়ে login করুন');return;}
  const prev=options; setOptions(next); setSaving(true);
  const r=await saveOptionsApi(next); setSaving(false);
  if(!r.ok){setOptions(prev); setMsg(r.message||'সেভ হয়নি'); return;}
  if(Array.isArray(r.options))setOptions(r.options);
  setMsg((note?note+' · ':'')+(r.message||'সেভ হয়েছে'));
 }
 function toggle(o){
  update(options.map(x=>x.id===o.id?{...x,enabled:!x.enabled}:x),
   o.name+(!o.enabled?' চালু হয়েছে — checkout-এ দেখাবে':' বন্ধ হয়েছে — checkout থেকে লুকানো'));
 }
 function submit(e){
  e.preventDefault();
  const v=validateOption(form,options);
  if(!v.ok){setErr(Object.values(v.errors)[0]);return;}
  setErr('');
  if(form.id){
   update(options.map(x=>x.id===form.id?{...x,...v.value,enabled:x.enabled}:x),
    v.value.name+' আপডেট হয়েছে');
  }else{
   update([...options,v.value],v.value.name+' যোগ হয়েছে — checkout-এ দেখাবে');
  }
  setForm({id:'',name:'',category:'mobile',color:'#067647',initials:'',account:'',instructions:'',qrImage:'',iconImage:''});
 }
 function edit(o){
  setForm({id:o.id,name:o.name,category:o.category,color:o.color,initials:o.initials||'',account:o.account||'',instructions:o.instructions||'',qrImage:o.qrImage||'',iconImage:o.iconImage||''});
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
       placeholder="যেমন: 017XXXXXXXX"/></div>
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
        if(f.size>500000){setErr('Icon image 500KB-এর মধ্যে হতে হবে');return;}
        const r=new FileReader();
        r.onload=()=>setForm(prev=>({...prev,iconImage:String(r.result)}));
        r.readAsDataURL(f);}}/>
      {form.iconImage&&<span style={{display:'flex',gap:10,alignItems:'center'}}>
       <MethodIcon option={{...form,name:form.name||'Icon'}} size={44}/>
       <button type="button" className="btn ghost sm"
        onClick={()=>setForm({...form,iconImage:''})}>Icon মুছুন</button></span>}</div>
     <div style={{gridColumn:'1/-1'}}><label htmlFor="opt-qr">
      QR image (Bangla QR-এর জন্য — image URL অথবা upload)</label>
      <input id="opt-qr" value={form.qrImage.startsWith('data:')?'':form.qrImage} maxLength={500}
       onChange={e=>setForm({...form,qrImage:e.target.value})}
       placeholder="https://…/bangla-qr.png"/>
      <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="QR image upload"
       onChange={e=>{const f=e.target.files?.[0]; if(!f)return;
        if(f.size>500000){setErr('QR image 500KB-এর মধ্যে হতে হবে');return;}
        const r=new FileReader();
        r.onload=()=>setForm(prev=>({...prev,qrImage:String(r.result)}));
        r.readAsDataURL(f);}}/>
      {form.qrImage&&<span style={{display:'flex',gap:10,alignItems:'center'}}>
       {/* eslint-disable-next-line @next/next/no-img-element */}
       <img src={form.qrImage} alt="QR preview" width={72} height={72}
        style={{border:'1px solid #d7e0ea',borderRadius:10,objectFit:'contain',background:'#fff'}}/>
       <button type="button" className="btn ghost sm"
        onClick={()=>setForm({...form,qrImage:'',iconImage:''})}>QR মুছুন</button></span>}
      <small style={{color:'#5b6b7c'}}>আসল Bangla QR পরে বসালেই checkout-এ
       দেখাবে; এখন খালি থাকলে demo placeholder দেখায়।</small></div>
     <div className="opt-preview" aria-hidden="true">
      <span className="pay-badge" style={{background:form.color}}>
       {form.initials||initialsOf(form.name)||'?'}</span>
      <b style={{color:form.color}}>{form.name||'Preview'}</b>
     </div>
    </div>
    {err&&<p className="field-error" role="alert">{err}</p>}
    <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
     <button type="submit" className="btn">{form.id?'Save Changes':'Add Option'}</button>
     {form.id&&<button type="button" className="btn ghost"
      onClick={()=>setForm({id:'',name:'',category:'mobile',color:'#067647',initials:'',account:'',instructions:'',qrImage:'',iconImage:''})}>Cancel</button>}
    </div>
   </form>
   <p style={{color:'#5b6b7c',fontSize:14,marginBottom:0}}>
    Option যোগ/চালু/বন্ধ করলেই সার্ভারে সেভ হয় — সব customer-এর checkout-এ
    সঙ্গে সঙ্গে কার্যকর (database বসানো থাকলে স্থায়ী)। আসল গেটওয়ে চালু করতে
    merchant API / লাইসেন্সপ্রাপ্ত গেটওয়ে লাগবে।</p>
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
    onClick={()=>{update(defaultOptions(),'Default options ফিরিয়ে আনা হয়েছে');}}>
    Reset defaults</button>
  </div>
  <p role="status" style={{color:'#5b6b7c',margin:'0 0 10px'}}>
   {enabledCount}টি চালু · {options.length-enabledCount}টি বন্ধ · {shown.length}টি দেখাচ্ছে</p>
  {saving&&<p role="status" style={{color:'#5b6b7c'}}>সেভ হচ্ছে…</p>}
  {msg&&<p className="field-ok" role="status">{msg}</p>}

  <div className="card"><div style={{overflowX:'auto'}}><table>
   <thead><tr><th>Option</th><th>Category</th><th>Status</th><th>Enable / Disable</th><th>Action</th></tr></thead>
   <tbody>{shown.map(o=>(
    <tr key={o.id}>
     <td><span style={{display:'flex',gap:10,alignItems:'center'}}>
      <MethodIcon option={o} size={34}/>
      <b style={{color:o.color}}>{o.name}</b>
      {o.custom&&<span className="badge pending">custom</span>}{o.account&&<small style={{color:'#5b6b7c'}}>{o.account}</small>}</span></td>
     <td>{categoryLabel(o.category)}</td>
     <td><span className={'badge '+(o.enabled?'paid':'failed')}>
      {o.enabled?'Enabled':'Disabled'}</span></td>
     <td><button type="button" role="switch" aria-checked={o.enabled}
       aria-label={o.name+(o.enabled?' disable করুন':' enable করুন')}
       className={'toggle'+(o.enabled?' on':'')} onClick={()=>toggle(o)}/></td>
     <td><span style={{display:'flex',gap:6}}>
       <button type="button" className="btn ghost sm" aria-label={o.name+' উপরে'} onClick={()=>move(o,-1)}>↑</button>
       <button type="button" className="btn ghost sm" aria-label={o.name+' নিচে'} onClick={()=>move(o,1)}>↓</button>
       <button type="button" className="btn ghost sm" onClick={()=>edit(o)}>Edit</button>
       {o.custom&&<button type="button" className="btn ghost sm" onClick={()=>remove(o)}>Delete</button>}
      </span></td>
    </tr>))}
    {shown.length===0&&<tr><td colSpan="5">
     <div className="empty"><b>কোনো option মেলেনি</b><br/>Search বা filter বদলে দেখুন।</div>
    </td></tr>}
   </tbody></table></div></div>
 </>);
}
