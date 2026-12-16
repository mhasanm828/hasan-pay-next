// Payment options catalogue (test mode). Brand names are shown as plain
// text / colour cards only — no copied logos. Enabling an option here does
// NOT connect a real gateway; merchant API / licensed gateway still needed.
export const CATEGORIES=[
 ['card','Card'],['mobile','Mobile Banking'],
 ['net','Net Banking'],['more','More'],
];
export const categoryLabel=(k)=>(CATEGORIES.find(c=>c[0]===k)||[])[1]||k;

const o=(id,name,category,color,initials,enabled=true)=>
 ({id,name,category,color,initials,enabled,custom:false});

export const DEFAULT_OPTIONS=[
 o('visa','Visa','card','#1a1f71','V'),
 o('mastercard','Mastercard','card','#eb001b','MC'),
 o('amex','Amex','card','#2e77bc','AX',false),
 o('bkash','bKash','mobile','#e2136e','b'),
 o('nagad','Nagad','mobile','#f6921e','N'),
 o('rocket','Rocket','mobile','#8c3494','R'),
 o('upay','Upay','mobile','#d9a400','U'),
 o('cellfin','CellFin','mobile','#0072bc','CF'),
 o('mcash','mCash','mobile','#009444','m'),
 o('tap','tap','mobile','#00a651','tap'),
 o('okwallet','OK Wallet','mobile','#f26522','OK'),
 o('pocket','Pocket','mobile','#6c2bd9','P'),
 o('pathaopay','Pathao Pay','mobile','#e31837','PP'),
 o('nexuspay','NexusPay','mobile','#00529b','NP',false),
 o('brac','BRAC Bank','net','#0057a8','BR',false),
 o('city','City Bank','net','#ed1c24','CB',false),
 o('ebl','EBL','net','#003da5','EBL',false),
 o('dbbl','DBBL','net','#007a3d','DB',false),
 o('gpay','Google Pay','more','#4285f4','G'),
 o('applepay','Apple Pay','more','#111111','',false),
 o('paypal','PayPal','more','#003087','PP',false),
 o('sslcommerz','SSLCommerz','more','#1b4f9c','SSL',false),
 o('stripe','Stripe','more','#635bff','S',false),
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
export function validateOption(f={},existing=[]){
 const errors={};
 const name=String(f.name||'').trim().replace(/\s+/g,' ');
 const category=CATEGORIES.some(c=>c[0]===f.category)?f.category:'mobile';
 const color=/^#[0-9a-fA-F]{6}$/.test(f.color||'')?f.color:'#067647';
 const initials=(String(f.initials||'').trim()||initialsOf(name)).slice(0,3);
 if(name.length<2||name.length>40)errors.name='Option-এর নাম ২–৪০ অক্ষর হতে হবে';
 if(existing.some(x=>x.name.toLowerCase()===name.toLowerCase()&&x.id!==f.id))
  errors.name='এই নামে option আগেই আছে';
 return {ok:Object.keys(errors).length===0,errors,
  value:{id:f.id||('custom-'+slugifyOption(name)),name,category,color,
   initials,enabled:f.enabled!==false,custom:true}};
}
export function mergeOptions(stored){
 if(!Array.isArray(stored))return DEFAULT_OPTIONS.map(x=>({...x}));
 const byId=new Map(stored.filter(x=>x&&x.id).map(x=>[x.id,x]));
 const merged=DEFAULT_OPTIONS.map(d=>{
  const s=byId.get(d.id);
  return s?{...d,enabled:s.enabled!==false}:{...d};
 });
 for(const s of stored)
  if(s&&s.custom&&s.id&&s.name)merged.push({...s,enabled:s.enabled!==false});
 return merged;
}
