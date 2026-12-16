import {notFound} from 'next/navigation';
import {getInvoice,dbConfigured} from '../../../lib/server/store';
import PrintButton from './PrintButton';
export const dynamic='force-dynamic';
export const metadata={title:'Invoice · Hasan Pay',robots:{index:false}};

export default async function InvoicePage({params}){
 if(!dbConfigured())notFound();
 const {id}=await params;
 const inv=await getInvoice(id).catch(()=>null);
 if(!inv)notFound();
 const p=inv.payment,m=inv.merchant;
 const paid=p.status==='verified', failed=p.status==='rejected';
 const date=p.createdAt?new Date(p.createdAt).toLocaleString('en-GB',{timeZone:'Asia/Dhaka',dateStyle:'medium',timeStyle:'short'}):'';
 const row=(k,v)=>(<div style={{display:'flex',justifyContent:'space-between',gap:16,padding:'9px 0',borderBottom:'1px solid #e6eaef'}}>
   <span style={{color:'#5b6b7c'}}>{k}</span><b style={{textAlign:'right',wordBreak:'break-all'}}>{v||'—'}</b></div>);
 return(<main className="pay-page">
  <div className="pay-shell" style={{maxWidth:640,position:'relative',overflow:'hidden'}}>
   {paid&&<div aria-label="PAID" style={{position:'absolute',top:86,right:-44,transform:'rotate(24deg)',
     background:'#15803d',color:'#fff',fontWeight:800,letterSpacing:3,padding:'8px 54px',
     fontSize:20,boxShadow:'0 4px 14px rgba(0,0,0,.25)',border:'2px dashed rgba(255,255,255,.7)'}}>PAID ✓</div>}
   {failed&&<div style={{position:'absolute',top:86,right:-44,transform:'rotate(24deg)',
     background:'#b91c1c',color:'#fff',fontWeight:800,letterSpacing:3,padding:'8px 44px',fontSize:20}}>FAILED</div>}
   <div style={{display:'flex',alignItems:'center',gap:14,borderBottom:'2px solid var(--navy)',paddingBottom:16}}>
    {m.logo?<img src={m.logo} alt="" style={{width:56,height:56,objectFit:'contain',borderRadius:12}}/>:null}
    <div><div style={{fontSize:22,fontWeight:800,color:'var(--navy)'}}>{m.name||'Hasan Pay'}</div>
     <div style={{color:'#5b6b7c',fontSize:14}}>{[m.supportPhone,m.supportEmail].filter(Boolean).join(' · ')}</div></div>
    <div style={{marginLeft:'auto',textAlign:'right'}}><div style={{fontWeight:800,fontSize:20}}>INVOICE</div>
     <div style={{color:'#5b6b7c',fontSize:13}}>{date}</div></div>
   </div>
   <div style={{marginTop:8}}>
    {row('Invoice / Order ID',p.orderId)}
    {row('Customer',p.customerName)}
    {row('Phone',p.customerPhone)}
    {row('Payment Method',p.method)}
    {row('Transaction ID (TrxID)',p.trxid)}
    {row('Status',paid?'✅ Paid / Received':failed?'❌ Failed':'⏳ Pending — যাচাই চলছে')}
   </div>
   <div style={{marginTop:16,background:'#f6f8fa',borderRadius:14,padding:'6px 16px'}}>
    {row('Amount','৳'+p.amount.toLocaleString())}
    {p.fee>0&&row('Fee','৳'+p.fee.toLocaleString())}
    <div style={{display:'flex',justifyContent:'space-between',padding:'12px 0',fontSize:19}}>
     <b>Total</b><b style={{color:'var(--navy)'}}>৳{(p.total||p.amount).toLocaleString()}</b></div>
   </div>
   <PrintButton/>
   <p style={{textAlign:'center',color:'#8a97a5',fontSize:13,marginTop:14}}>
    {paid?'ধন্যবাদ! আপনার পেমেন্ট পাওয়া গেছে।':'পেমেন্ট যাচাই শেষে status update হবে।'}<br/>Powered by Hasan Pay</p>
  </div>
 </main>);
}
