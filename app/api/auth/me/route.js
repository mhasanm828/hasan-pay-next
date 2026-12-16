import {currentUser,json,databaseSetupResponse,databaseErrorResponse} from '../../../../lib/server/auth';
import {dbMode} from '../../../../lib/server/store';
export const runtime='nodejs'; export const dynamic='force-dynamic';
export async function GET(req){
 const setup=databaseSetupResponse(); if(setup)return setup;
 try{
  const user=await currentUser(req);
  return json({ok:!!user,user,mode:dbMode()},user?200:401);
 }catch(e){return databaseErrorResponse(e);}
}
