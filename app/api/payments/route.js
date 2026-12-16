// TEST MODE ONLY — simulated TrxID verification, no real money, no secrets.
import {NextResponse} from 'next/server';
import {validatePayment,isTestTrxId} from '../../../lib/payments';
export const runtime='nodejs'; export const dynamic='force-dynamic';
const used=new Set(); const hits=new Map(); // demo-only, resets on restart
const WINDOW=60_000, LIMIT=20;
function rateLimited(req){
  const ip=(req.headers.get('x-forwarded-for')||'local').split(',')[0].trim();
  const now=Date.now(), list=(hits.get(ip)||[]).filter(t=>now-t<WINDOW);
  list.push(now); hits.set(ip,list); return list.length>LIMIT;
}
const json=(b,s=200)=>NextResponse.json(b,{status:s,headers:{'Cache-Control':'no-store'}});
export async function POST(req){
  if(rateLimited(req)) return json({code:'rate_limited',message:'অনেকবার চেষ্টা হয়েছে — এক মিনিট পর আবার চেষ্টা করুন'},429);
  if(!(req.headers.get('content-type')||'').includes('application/json'))
    return json({code:'invalid_content_type',message:'Content-Type application/json হতে হবে'},415);
  const raw=await req.text().catch(()=> '');
  if(raw.length>4096) return json({code:'too_large',message:'Request অনেক বড়'},413);
  let body; try{body=JSON.parse(raw);}catch{return json({code:'invalid_json',message:'JSON ঠিক নেই'},400);}
  const v=validatePayment(body);
  if(!v.ok) return json({code:v.code,message:v.error},v.status);
  if(used.has(v.trxid)) return json({code:'duplicate_trxid',status:'failed',message:'এই TrxID আগেই ব্যবহার হয়েছে'},409);
  const ok=isTestTrxId(v.trxid);
  if(ok) used.add(v.trxid);
  return json({mode:'test',status:ok?'paid':'failed',orderId:v.orderId,amount:v.amount,method:v.method,
    message:ok?'Payment verified (test mode — no real money)':'TrxID মেলেনি — test-এ DEMO1234 / TESTxxxx দিন'},ok?200:402);
}
export async function GET(){return json({mode:'test',status:'ok',
  note:'Demo API. Real payments need merchant API / licensed gateway.',methods:['bKash','Nagad','Rocket','Upay']});}
