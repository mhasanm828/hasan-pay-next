'use client';
// Demo auth storage (test mode only).
// The password is never stored in plain text: only a salted SHA-256 hash
// is kept in this browser's localStorage. This is NOT production auth —
// a real deployment needs a server, database and proper password hashing
// (bcrypt/argon2) with httpOnly session cookies.
const USER_KEY='hasanpay_demo_user_v1';
const SESSION_KEY='hasanpay_demo_session_v1';

async function hashPassword(password,salt){
 const data=new TextEncoder().encode(salt+':'+password);
 const buf=await crypto.subtle.digest('SHA-256',data);
 return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function randomSalt(){
 const a=new Uint8Array(16); crypto.getRandomValues(a);
 return [...a].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function getStoredUser(){
 try{return JSON.parse(localStorage.getItem(USER_KEY)||'null');}catch{return null;}
}
export async function registerDemoUser({name,business,email,phone},password){
 const existing=getStoredUser();
 if(existing&&existing.email===email)
  return {ok:false,error:'এই email দিয়ে আগেই account আছে — login করুন'};
 const salt=randomSalt();
 const user={name,business,email,phone,salt,
  passwordHash:await hashPassword(password,salt),
  createdAt:new Date().toISOString(),mode:'demo'};
 localStorage.setItem(USER_KEY,JSON.stringify(user));
 return {ok:true,user:publicUser(user)};
}
export async function loginDemoUser(email,password){
 const user=getStoredUser();
 if(!user)return {ok:false,error:'এই ব্রাউজারে কোনো account নেই — আগে sign up করুন, অথবা demo account ব্যবহার করুন'};
 if(user.email!==email)return {ok:false,error:'Email বা password ভুল'};
 const hash=await hashPassword(password,user.salt);
 if(hash!==user.passwordHash)return {ok:false,error:'Email বা password ভুল'};
 return {ok:true,user:publicUser(user)};
}
export function publicUser(u){
 return u?{name:u.name,business:u.business,email:u.email,phone:u.phone||'',mode:'demo'}:null;
}
export function startSession(user,remember){
 const s=JSON.stringify({...user,loginAt:new Date().toISOString()});
 (remember?localStorage:sessionStorage).setItem(SESSION_KEY,s);
 (remember?sessionStorage:localStorage).removeItem(SESSION_KEY);
}
export function getSession(){
 try{
  return JSON.parse(sessionStorage.getItem(SESSION_KEY)||
   localStorage.getItem(SESSION_KEY)||'null');
 }catch{return null;}
}
export function endSession(){
 sessionStorage.removeItem(SESSION_KEY);
 localStorage.removeItem(SESSION_KEY);
}
export const DEMO_USER={name:'Demo Merchant',business:'Marketing Fest (Demo)',
 email:'demo@hasanpay.test',phone:'',mode:'demo'};
