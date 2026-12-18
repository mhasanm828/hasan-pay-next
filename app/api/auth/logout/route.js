import {endSession,json,csrfBlocked} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const csrf=csrfBlocked(req); if(csrf)return csrf;
 const cookie=await endSession(req);
 return json({ok:true,message:'লগআউট হয়েছে'},200,{'Set-Cookie':cookie});
}
