import {setMerchantStatus,dbMode} from '../../../../../lib/server/store';
import {currentUser,readJson,json,csrfBlocked,databaseSetupResponse,databaseErrorResponse} from '../../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function PATCH(req,{params}){
 const setup=databaseSetupResponse(); if(setup)return setup;
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 try{
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 if(!user.isSuperAdmin)
  return json({ok:false,code:'forbidden',message:'শুধু super-admin merchant approve/suspend করতে পারবে'},403);
 const {data,error,status}=await readJson(req);
 if(error)return json({ok:false,code:error,message:'ভুল অনুরোধ'},status);
 if(!['pending','approved','suspended'].includes(data.status))
  return json({ok:false,code:'validation',message:'status হবে pending / approved / suspended'},422);
 const {id}=await params;
 if(id===user.id&&data.status!=='approved')
  return json({ok:false,code:'validation',message:'নিজের account suspend/pending করা যাবে না'},422);
 const merchant=await setMerchantStatus(id,data.status);
 if(!merchant)return json({ok:false,code:'not_found',message:'Merchant পাওয়া যায়নি'},404);
 return json({ok:true,mode:dbMode(),merchant,
  message:data.status==='approved'?'Merchant approved — checkout live হবে':
   data.status==='suspended'?'Merchant suspended — checkout বন্ধ থাকবে':'Merchant pending করা হয়েছে'});
 }catch(e){return databaseErrorResponse(e);}
}
