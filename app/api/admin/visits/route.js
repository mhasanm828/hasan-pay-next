import {visitStats} from '../../../../lib/server/store';
import {currentUser,json,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{const user=await currentUser(req);
  if(!user)return json({ok:false,message:'আগে login করুন'},401);
  return json({ok:true,...await visitStats()});
 }catch(e){return databaseErrorResponse(e);}
}
