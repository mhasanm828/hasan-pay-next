// Payment options catalogue (method names only — numbers/QR/icons are set by admin in the database). Brand names are shown as plain
// text / colour cards only — no copied logos. Enabling an option here does
// NOT connect a real gateway; merchant API / licensed gateway still needed.
export const CATEGORIES=[
 ['mobile','Mobile Banking'],['net','Net Banking'],['bank','Bank'],
];
export const categoryLabel=(k)=>(CATEGORIES.find(c=>c[0]===k)||[])[1]||k;
// Checkout tabs: ALL categories always show (Mobile / Net / Card / More)
// so customers can see every way to pay exists. A category with no
// enabled option is disabled (grey, not clickable) instead of hidden —
// tapping it must never show other categories' methods.
export const TAB_ORDER=['mobile','net','bank'];
export const checkoutTabs=(options)=>TAB_ORDER.map(k=>{
 const label=categoryLabel(k);
 const count=(options||[]).filter(o=>o.category===k).length;
 return {key:k,label,count,disabled:count===0};
});
export const visibleCategories=(options)=>
 CATEGORIES.filter(([k])=>(options||[]).some(o=>o.category===k));

const o=(id,name,category,color,initials,enabled=false)=>
 ({id,name,category,color,initials,enabled,custom:false,feePercent:0,feeFixed:0});

export const DEFAULT_OPTIONS=[
 o('bkash','bKash','mobile','#e2136e','b'),
 o('bkash-merchant','bKash Merchant','mobile','#e2136e','bM'),
 o('nagad','Nagad','mobile','#f6921e','N'),
 o('rocket','Rocket','mobile','#8c3494','R'),
 o('upay','Upay','mobile','#d9a400','U'),
 o('cellfin','CellFin','mobile','#0072bc','CF'),
 o('mcash','mCash','mobile','#009444','m'),
 o('tap','tap','mobile','#00a651','tap'),
 o('okwallet','OK Wallet','mobile','#f26522','OK'),
 o('pocket','Pocket','mobile','#6c2bd9','P'),
 o('pathaopay','Pathao Pay','mobile','#e31837','PP'),
 o('nexuspay','NexusPay','net','#00529b','NP' ),
 o('brac','BRAC Bank','bank','#0057a8','BR' ),
 o('city','City Bank','bank','#ed1c24','CB' ),
 o('ebl','EBL','bank','#003da5','EBL' ),
 o('dbbl','DBBL','bank','#007a3d','DB' ),
 o('nrbc','NRBC Bank','bank','#006a4e','NR' ),
 o('dhaka-bank','Dhaka Bank','bank','#8c1d40','DH' ),
 o('islami-bank','Islami Bank','bank','#009444','IB' ),
 o('banglaqr','Bangla QR','net','#009444','QR'),
];

export function slugifyOption(name){
 return String(name||'').trim().toLowerCase()
  .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);
}
export function initialsOf(name){
 const w=String(name||'').trim().split(/\s+/).filter(Boolean);
 if(!w.length)return '?';
 return (w.length===1?w[0].slice(0,2):w[0][0]+w[1][0]).toUpperCase();
}
export const validImage=v=>(/^https:\/\/[^\s]{4,500}$/.test(v||'')||
 /^data:image\/(png|jpe?g|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v||''))
 ?String(v).slice(0,700000):'';
export function validateOption(f={},existing=[]){
 const errors={};
 const name=String(f.name||'').trim().replace(/\s+/g,' ');
 const category=CATEGORIES.some(c=>c[0]===f.category)?f.category:'mobile';
 const color=/^#[0-9a-fA-F]{6}$/.test(f.color||'')?f.color:'#067647';
 const initials=(String(f.initials||'').trim()||initialsOf(name)).slice(0,3);
 const feePercent=f.feePercent===''||f.feePercent==null?0:Number(f.feePercent);
 const feeFixed=f.feeFixed===''||f.feeFixed==null?0:Number(f.feeFixed);
 if(!Number.isFinite(feePercent)||feePercent<0||feePercent>100)
  errors.feePercent='Fee % ০–১০০-এর মধ্যে হতে হবে';
 if(!Number.isFinite(feeFixed)||feeFixed<0||feeFixed>100000||!Number.isInteger(feeFixed))
  errors.feeFixed='Fixed fee ৳০–৳১,০০,০০০ পূর্ণ সংখ্যা হতে হবে';
 if(name.length<2||name.length>40)errors.name='Option-এর নাম ২–৪০ অক্ষর হতে হবে';
 if(existing.some(x=>x.name.toLowerCase()===name.toLowerCase()&&x.id!==f.id))
  errors.name='এই নামে option আগেই আছে';
 return {ok:Object.keys(errors).length===0,errors,
  value:{id:f.id||('custom-'+slugifyOption(name)),name,category,color,
   initials,enabled:f.enabled!==false,custom:true,
   account:String(f.account||'').trim().slice(0,30),
   instructions:String(f.instructions||'').trim().slice(0,1500),
   qrImage:validImage(f.qrImage),iconImage:validImage(f.iconImage),
   feePercent:Math.round(feePercent*100)/100,feeFixed}};
}
export function mergeOptions(stored){
 if(!Array.isArray(stored))return DEFAULT_OPTIONS.map(x=>({...x}));
 const byId=new Map(stored.filter(x=>x&&x.id).map(x=>[x.id,x]));
 const merged=DEFAULT_OPTIONS.map(d=>{
  const s=byId.get(d.id);
  return s?{...d,...s,enabled:s.enabled!==false}:{...d};
 });
 for(const s of stored)
  if(s&&s.custom&&s.id&&s.name)merged.push({...s,enabled:s.enabled!==false});
 return merged;
}

// Step-by-step payment instructions shown on checkout for the selected
// option. Admin can override per option (one step per line, placeholders
// {number} {amount} {reference} {method}). PIN/OTP is only ever entered
// in the customer's own app — never on Hasan Pay.
export function instructionSteps(option,{amount,orderId,reference}={}){
 const fill=s=>String(s)
  .replaceAll('{number}',option.account||'—')
  .replaceAll('{amount}','৳'+Number(amount||0).toLocaleString())
  .replaceAll('{reference}',cleanReference(reference||orderId||''))
  .replaceAll('{method}',option.name);
 if(option.instructions&&option.instructions.trim())
  return option.instructions.split('\n').map(s=>s.trim()).filter(Boolean).map(fill);
 if(option.id==='banglaqr'||/qr/i.test(option.name))return [
  'আপনার ব্যাংক / মোবাইল ব্যাংকিং app খুলুন এবং QR Scan-এ যান',
  'উপরের Bangla QR code-টি scan করুন',
  fill('Amount মিলিয়ে নিন: {amount}'),
  fill('Reference-এ লিখুন: {reference}'),
  'নিজের app-এ নিজের PIN দিয়ে পেমেন্ট সম্পন্ন করুন (PIN এখানে কখনো দেবেন না)',
  'পেমেন্ট শেষে প্রাপ্ত TrxID নিচে বসিয়ে Submit করুন',
 ];
 if(option.id==='bkash-merchant'||/merchant/i.test(option.name))return [
  'আপনার bKash app খুলুন এবং "Payment"-এ যান (Send Money নয়)',
  option.account?fill('Merchant নম্বরটি বসান: {number} (Copy বাটন ব্যবহার করতে পারেন)')
   :'Merchant নম্বর এখনো সেট করা হয়নি — Admin Panel থেকে নম্বর বসান',
  fill('Amount দিন: {amount}'),
  fill('Reference-এ লিখুন: {reference}'),
  'নিজের app-এ নিজের PIN দিয়ে Payment সম্পন্ন করুন (PIN এখানে কখনো দেবেন না)',
  'পেমেন্ট শেষে SMS/app-এ পাওয়া TrxID নিচে বসিয়ে Submit করুন',
 ];
 const acct=option.account?fill('নম্বরটি বসান: {number} (Copy বাটন ব্যবহার করতে পারেন)')
   :'পেমেন্ট নম্বর এখনো সেট করা হয়নি — Admin Panel থেকে নম্বর বসান';
 const tail=[fill('Amount দিন: {amount}'),fill('Reference-এ লিখুন: {reference}'),
  'নিজের app-এ নিজের PIN দিয়ে সম্পন্ন করুন (PIN এখানে কখনো দেবেন না)',
  'পেমেন্ট শেষে SMS/app-এ পাওয়া TrxID নিচে বসিয়ে Submit করুন'];
 const M={
  bkash:['bKash app খুলুন','"Send Money"-তে যান (Payment নয়)',acct,...tail],
  nagad:['Nagad app খুলুন','"Send Money"-তে যান',acct,...tail],
  rocket:['Rocket app খুলুন','"Send Money"-তে যান',acct,...tail],
  upay:['Upay app খুলুন','"Send Money"-তে যান',acct,...tail],
  cellfin:['CellFin app খুলুন','"Fund Transfer / Send Money"-তে যান',acct,...tail],
  mcash:['mCash app খুলুন','"Send Money"-তে যান',acct,...tail],
  tap:['tap app খুলুন','"Send Money"-তে যান',acct,...tail],
  okwallet:['OK Wallet app খুলুন','"Send Money"-তে যান',acct,...tail],
  pocket:['Pocket app খুলুন','"Send Money"-তে যান',acct,...tail],
  pathaopay:['Pathao Pay app খুলুন','"Send Money"-তে যান',acct,...tail],
  nexuspay:['NexusPay app খুলুন','"Fund Transfer"-এ যান',acct,...tail],
 };
 if(M[option.id])return M[option.id];
 if(option.category==='net'||option.category==='bank')return [
  fill('নিজের ব্যাংকের internet banking / app-এ login করুন'),
  fill('"Fund Transfer" (NPSB/BEFTN)-এ গিয়ে {method} বেছে নিন'),
  option.account?fill('Account নম্বর বসান: {number} (Copy বাটন ব্যবহার করতে পারেন)')
   :'Account নম্বর এখনো সেট করা হয়নি — Admin Panel থেকে বসান',
  fill('Amount দিন: {amount}'),
  fill('Reference / Remarks-এ লিখুন: {reference}'),
  'নিজের ব্যাংকের নিয়মে OTP দিয়ে transfer সম্পন্ন করুন (OTP এখানে দেবেন না)',
  'Transaction reference / TrxID কপি করে নিচে বসিয়ে Submit করুন',
 ];
 if(option.category==='card')return [
  fill('নিজের ব্যাংকের app / internet banking-এ {method} card-এর bill/payment-এ যান'),
  option.account?fill('Card/account নম্বর বসান: {number}'):fill('Amount দিন: {amount}'),
  fill('Amount: {amount} · Reference: {reference}'),
  'নিজের ব্যাংকের নিয়মে সম্পন্ন করে TrxID/reference কপি করুন',
  'নিচে TrxID বসিয়ে Submit করুন',
 ];
 return [fill('আপনার {method} app খুলুন এবং "Send Money"-তে যান'),acct,...tail];
}

// An option is only usable after admin setup: a payment number/account,
// or a QR image for QR methods. Without setup it cannot be enabled and
// never appears on checkout.
export function isOptionSetup(o){
 if(!o)return false;
 if(o.id==='banglaqr'||/qr/i.test(o.name||''))return !!o.qrImage; // ছবি ছাড়া Bangla QR save/enable হবে না
 return !!String(o.account||'').trim();
}
export const isOptionLive=o=>!!o?.enabled&&isOptionSetup(o);

// Per-method fee set by admin: fee = round(amount × feePercent%) + feeFixed.
// Customer pays `total`; base `amount` stays the main site's amount.
export function computeFee(amount,option={}){
 const base=Math.max(0,Math.round(Number(amount)||0));
 const feePercent=Math.min(100,Math.max(0,Number(option.feePercent)||0));
 const feeFixed=Math.max(0,Math.round(Number(option.feeFixed)||0));
 const fee=Math.round(base*feePercent/100)+feeFixed;
 return {amount:base,feePercent,feeFixed,fee,total:base+fee};
}
export const feeLabel=o=>{
 const p=Number(o?.feePercent)||0,f=Number(o?.feeFixed)||0;
 if(!p&&!f)return 'Fee নেই';
 return 'Fee: '+[p?p+'%':'',f?'৳'+f.toLocaleString():''].filter(Boolean).join(' + ');
};

// Payment references must never contain a hyphen (MFS/bank reference
// fields reject it) — strip every non-alphanumeric character.
export function cleanReference(value){
 return String(value||'').replace(/[^A-Za-z0-9]/g,'');
}
// Short payment reference: last part of the name + full registration,
// no space/hyphen (e.g. "Md Hasan Mahmud" + 21223052045 -> Mahmud21223052045,
// stall "ST27-003" -> ...ST27003). Bank/MFS reference fields are short.
export function shortReference(name,orderId){
 const order=cleanReference(orderId);
 const parts=String(name||'').trim().split(/\s+/).filter(Boolean);
 let last=parts.length?parts[parts.length-1].replace(/[^A-Za-z0-9]/g,''):'';
 if(last.length<2&&parts.length>1)last=parts[parts.length-2].replace(/[^A-Za-z0-9]/g,'');
 if(!last)return order;
 if(!order)return last;
 return last+order;
}
// NexusPay is DBBL internet banking, and bank accounts belong under
// Net Banking — older saved rows may still say 'mobile', so normalise
// on read or the Net Banking tab looks empty after redeploy.
const NET_IDS=new Set(['nexuspay','cellfin','banglaqr']);
const BANK_IDS=new Set(['brac','city','ebl','dbbl','nrbc','dhaka-bank','islami-bank']);
// CellFin (Islami Bank) is a mobile-banking app, never Card/Net —
// force it even if an old saved row has the wrong category.
const MOBILE_IDS=new Set(['bkash','bkash-merchant','nagad','rocket','upay','mcash','tap','okwallet','pocket','pathaopay']);
export function normalizeOptionCategory(o){
 if(!o)return o;
 if(MOBILE_IDS.has(o.id))return {...o,category:'mobile'}; // CellFin: admin যেখানে রাখবে সেখানেই (Hasan, 16 Dec — Net Banking)
 if(BANK_IDS.has(o.id)||/\bbank\b/i.test(o.name||''))return {...o,category:'bank'};
 if(NET_IDS.has(o.id)||/nexus|cellfin/i.test(o.name||''))return {...o,category:'net'};
 if(o.category==='card'||o.category==='more')return {...o,category:'hidden',enabled:false};
 return o;
}
