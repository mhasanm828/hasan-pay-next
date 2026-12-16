import {randomUUID,randomBytes} from 'node:crypto';
import {findUserByEmail,createUser,publicUser,dbMode} from '../../../../lib/server/store';
import {hashPassword,startSession,rateLimited,clientIp,json} from '../../../../lib/server/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// One-click demo merchant. Demo users can look around but cannot change
// payment options (enforced in /api/options), so this is safe to expose.
export async function POST(req){
 if(rateLimited('demo:'+clientIp(req),20))return json({ok:false,code:'rate_limited',message:'কিছুক্ষণ পরে চেষ্টা করুন'},429);
 let row=await findUserByEmail('demo@hasanpay.test');
 if(!row){
  const u={id:randomUUID(),name:'Demo Merchant',business:'Marketing Fest (Demo)',
   email:'demo@hasanpay.test',phone:'',isDemo:true,
   passwordHash:await hashPassword(randomBytes(24).toString('base64'))};
  await createUser(u); row=u;
 }
 const cookie=await startSession(row.id,false,req);
 return json({ok:true,user:publicUser(row),mode:dbMode()},200,{'Set-Cookie':cookie});
}
