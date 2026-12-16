'use client';
import {useMemo,useState} from 'react';
import {CATEGORIES,categoryLabel,validateOption,initialsOf} from '../../lib/options';
import {saveOptions,resetOptions} from './options';

export default function OptionsManager({options,setOptions}){
 const [query,setQuery]=useState(''); const [cat,setCat]=useState('all');
 const [form,setForm]=useState({id:'',name:'',category:'mobile',color:'#067647',initials:''});
 const [err,setErr]=useState(''); const [msg,setMsg]=useState('');
 const shown=useMemo(()=>options.filter(o=>
  (cat==='all'||o.category===cat)&&
  o.name.toLowerCase().includes(query.toLowerCase())),[options,cat,query]);
 const enabledCount=options.filter(o=>o.enabled).length;

 function update(next,note){
  setOptions(next); saveOptions(next); if(note)setMsg(note);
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
  setForm({id:'',name:'',category:'mobile',color:'#067647',initials:''});
 }
 function edit(o){
  setForm({id:o.id,name:o.name,category:o.category,color:o.color,initials:o.initials||''});
  setErr(''); window.scrollTo({top:0,behavior:'smooth'});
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
      onClick={()=>setForm({id:'',name:'',category:'mobile',color:'#067647',initials:''})}>Cancel</button>}
    </div>
   </form>
   <p style={{color:'#5b6b7c',fontSize:14,marginBottom:0}}>
    Option যোগ/চালু করলেই checkout-এ দেখাবে (এই ব্রাউজারে সংরক্ষিত, demo)।
    আসল গেটওয়ে চালু করতে merchant API / লাইসেন্সপ্রাপ্ত গেটওয়ে লাগবে।</p>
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
    onClick={()=>{update(resetOptions(),'Default options ফিরিয়ে আনা হয়েছে');}}>
    Reset defaults</button>
  </div>
  <p role="status" style={{color:'#5b6b7c',margin:'0 0 10px'}}>
   {enabledCount}টি চালু · {options.length-enabledCount}টি বন্ধ · {shown.length}টি দেখাচ্ছে</p>
  {msg&&<p className="field-ok" role="status">{msg}</p>}

  <div className="card"><div style={{overflowX:'auto'}}><table>
   <thead><tr><th>Option</th><th>Category</th><th>Status</th><th>Enable / Disable</th><th>Action</th></tr></thead>
   <tbody>{shown.map(o=>(
    <tr key={o.id}>
     <td><span style={{display:'flex',gap:10,alignItems:'center'}}>
      <span className="pay-badge sm" style={{background:o.color}}>{o.initials||o.name[0]}</span>
      <b style={{color:o.color}}>{o.name}</b>
      {o.custom&&<span className="badge pending">custom</span>}</span></td>
     <td>{categoryLabel(o.category)}</td>
     <td><span className={'badge '+(o.enabled?'paid':'failed')}>
      {o.enabled?'Enabled':'Disabled'}</span></td>
     <td><button type="button" role="switch" aria-checked={o.enabled}
       aria-label={o.name+(o.enabled?' disable করুন':' enable করুন')}
       className={'toggle'+(o.enabled?' on':'')} onClick={()=>toggle(o)}/></td>
     <td>{o.custom?(<span style={{display:'flex',gap:6}}>
       <button type="button" className="btn ghost sm" onClick={()=>edit(o)}>Edit</button>
       <button type="button" className="btn ghost sm" onClick={()=>remove(o)}>Delete</button>
      </span>):<small style={{color:'#5b6b7c'}}>built-in</small>}</td>
    </tr>))}
    {shown.length===0&&<tr><td colSpan="5">
     <div className="empty"><b>কোনো option মেলেনি</b><br/>Search বা filter বদলে দেখুন।</div>
    </td></tr>}
   </tbody></table></div></div>
 </>);
}
