// TEST MODE ONLY — simulated TrxID verification, no real money.
import {NextResponse} from 'next/server';
const used=new Set();
export async function POST(req){
 const {amount,method,trxid}=await req.json().catch(()=>({}));
 if(!(amount>0)) return NextResponse.json({message:'Amount ঠিক নেই'},{status:400});
 if(!['bKash','Nagad','Rocket','Upay'].includes(method)) return NextResponse.json({message:'Method বেছে নিন'},{status:400});
 const t=String(trxid||'').toUpperCase().trim();
 if(!/^[A-Z0-9]{8,16}$/.test(t)) return NextResponse.json({message:'TrxID format ভুল (8-16 অক্ষর/সংখ্যা)'},{status:400});
 if(used.has(t)) return NextResponse.json({message:'এই TrxID আগেই ব্যবহার হয়েছে'},{status:409});
 const ok=t==='DEMO1234'||t.startsWith('TEST');
 if(ok) used.add(t);
 return NextResponse.json({status:ok?'paid':'failed',message:ok?'Payment verified (test mode)':'TrxID মেলেনি — test-এ DEMO1234 / TESTxxxx দিন'},{status:ok?200:402});
}
export async function GET(){return NextResponse.json({mode:'test',note:'Demo API. Real payments need merchant API / licensed gateway.'})}
