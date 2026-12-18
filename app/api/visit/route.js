import {recordVisit} from '../../../lib/server/store';
import {json,rateLimited,clientIp,databaseSetupResponse} from '../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
  if(rateLimited('visit:'+clientIp(req),120,60e3))return json({ok:false},429);
  const b=await req.json().catch(()=>({}));
  const vid=String(b.vid||''), path=String(b.path||'/');
  if(!/^[A-Za-z0-9_-]{8,64}$/.test(vid)||!path.startsWith('/')||path.length>80)
   return json({ok:false},422);
  await recordVisit(vid,path); return json({ok:true});
 }catch{return json({ok:false},500);}
}
