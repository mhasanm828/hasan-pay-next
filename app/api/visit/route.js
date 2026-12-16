import {recordVisit} from '../../../lib/server/store';
import {json,databaseSetupResponse} from '../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{const b=await req.json().catch(()=>({}));
  await recordVisit(b.vid,b.path); return json({ok:true});
 }catch{return json({ok:false},500);}
}
