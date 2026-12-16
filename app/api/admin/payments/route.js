import {listPayments,dbMode} from '../../../../lib/server/store';
import {currentUser,json} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function GET(req){
 const user=await currentUser(req);
 if(!user)return json({ok:false,code:'unauthorized',message:'আগে login করুন'},401);
 return json({ok:true,mode:dbMode(),payments:await listPayments(100)});
}
