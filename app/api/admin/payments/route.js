import {listPayments,dbMode} from '../../../../lib/server/store';
import {currentUser,json,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
  const user=await currentUser(req);
  if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
  return json({ok:true,mode:dbMode(),payments:await listPayments(user.id,100)});
 }catch(e){return databaseErrorResponse(e);}
}
