import {deleteLink} from '../../../../../lib/server/store';
import {currentUser,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function DELETE(req,{params}){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
  const user=await currentUser(req);
  if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
  const {id}=await params;
  const gone=await deleteLink(user.id,id);
  if(!gone)return json({ok:false,code:'not_found',message:'Link পাওয়া যায়নি'},404);
  return json({ok:true,message:'Payment link মুছে গেছে'});
 }catch(e){return databaseErrorResponse(e);}
}
