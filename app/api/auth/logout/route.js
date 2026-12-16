import {endSession,json} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function POST(req){
 const cookie=await endSession(req);
 return json({ok:true,message:'লগআউট হয়েছে'},200,{'Set-Cookie':cookie});
}
