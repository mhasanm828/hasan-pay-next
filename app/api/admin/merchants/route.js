import {listMerchants,dbMode} from '../../../../lib/server/store';
import {currentUser,json,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Super-admin only (SUPER_ADMIN_EMAILS env).
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 if(!user.isSuperAdmin)
  return json({ok:false,code:'forbidden',message:'শুধু super-admin এই তালিকা দেখতে পারবে'},403);
 return json({ok:true,mode:dbMode(),merchants:await listMerchants()});
 }catch(e){return databaseErrorResponse(e);}
}
