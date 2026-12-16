// Server-side data store: Neon Postgres via DATABASE_URL only.
// There is NO in-memory/demo fallback: without DATABASE_URL every
// data call fails with a clear setup error (see SETUP_MESSAGE).
// Tables are created automatically on first use; no migration step.
import {neon} from '@neondatabase/serverless';
import {DEFAULT_OPTIONS} from '../options.js';

export const dbConfigured=()=>!!process.env.DATABASE_URL;
export const dbMode=()=>dbConfigured()?'database':'setup-required';
export const SETUP_MESSAGE='Database সেটআপ হয়নি — Vercel-এ DATABASE_URL (Neon Postgres) বসিয়ে আবার deploy করুন। README-তে ধাপে ধাপে নির্দেশনা আছে।';
export class DatabaseNotConfigured extends Error{
 constructor(){super(SETUP_MESSAGE);this.code='database_not_configured';this.status=503;}
}
export function requireDatabase(){if(!dbConfigured())throw new DatabaseNotConfigured();}

let sqlClient=null, schemaReady=null;
function sql(){
 requireDatabase();
 if(!sqlClient)sqlClient=neon(process.env.DATABASE_URL);
 return sqlClient;
}
async function ensureSchema(){
 if(!schemaReady){
  schemaReady=(async()=>{
   const q=sql();
   await q`CREATE TABLE IF NOT EXISTS users(
     id TEXT PRIMARY KEY, name TEXT NOT NULL, business TEXT NOT NULL,
     email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '',
     password_hash TEXT NOT NULL,
     created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS sessions(
     token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ DEFAULT now())`;
   await q`CREATE TABLE IF NOT EXISTS payment_options(
     id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
     color TEXT NOT NULL, initials TEXT DEFAULT '', enabled BOOLEAN DEFAULT TRUE,
     custom BOOLEAN DEFAULT FALSE, sort INT DEFAULT 0, account TEXT DEFAULT '', instructions TEXT DEFAULT '', qr_image TEXT DEFAULT '', icon_image TEXT DEFAULT '', fee_percent DOUBLE PRECISION DEFAULT 0, fee_fixed INT DEFAULT 0)`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS account TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS instructions TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS qr_image TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS icon_image TEXT DEFAULT ''`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS fee_percent DOUBLE PRECISION DEFAULT 0`;
   await q`ALTER TABLE payment_options ADD COLUMN IF NOT EXISTS fee_fixed INT DEFAULT 0`;
   await q`CREATE TABLE IF NOT EXISTS settings(
     key TEXT PRIMARY KEY, value TEXT DEFAULT '')`;
   await q`CREATE TABLE IF NOT EXISTS payments(
     id TEXT PRIMARY KEY, order_id TEXT NOT NULL, amount INT NOT NULL,
     method TEXT NOT NULL, trxid TEXT UNIQUE NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending',
     customer_name TEXT DEFAULT '', customer_phone TEXT DEFAULT '',
     customer_email TEXT DEFAULT '', return_url TEXT DEFAULT '',
     note TEXT DEFAULT '', verified_by TEXT DEFAULT '', fee INT DEFAULT 0, total INT DEFAULT 0,
     created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now())`;
   await q`ALTER TABLE payments ADD COLUMN IF NOT EXISTS fee INT DEFAULT 0`;
   await q`ALTER TABLE payments ADD COLUMN IF NOT EXISTS total INT DEFAULT 0`;
   const rows=await q`SELECT count(*)::int AS c FROM payment_options`;
   if(rows[0].c===0){
    for(let i=0;i<DEFAULT_OPTIONS.length;i++){
     const o=DEFAULT_OPTIONS[i];
     await q`INSERT INTO payment_options(id,name,category,color,initials,enabled,custom,sort)
       VALUES(${o.id},${o.name},${o.category},${o.color},${o.initials},${o.enabled},FALSE,${i})
       ON CONFLICT(id) DO NOTHING`;
    }
   }
  })().catch(e=>{schemaReady=null;throw e;});
 }
 return schemaReady;
}

const pub=u=>u?{id:u.id,name:u.name,business:u.business,email:u.email,
 phone:u.phone||'',mode:dbMode()}:null;

export async function findUserByEmail(email){
 await ensureSchema();
 const r=await sql()`SELECT * FROM users WHERE email=${email}`;
 return r[0]||null;
}
export async function createUser(u){
 await ensureSchema();
 await sql()`INSERT INTO users(id,name,business,email,phone,password_hash)
   VALUES(${u.id},${u.name},${u.business},${u.email},${u.phone||''},${u.passwordHash})`;
 return pub(u);
}
export async function createSession(tokenHash,userId,expiresAt){
 await ensureSchema();
 await sql()`INSERT INTO sessions(token_hash,user_id,expires_at)
   VALUES(${tokenHash},${userId},${expiresAt.toISOString()})`;
}
export async function userForSession(tokenHash){
 if(!tokenHash)return null;
 await ensureSchema();
 const r=await sql()`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
   WHERE s.token_hash=${tokenHash} AND s.expires_at>now()`;
 return pub(r[0]);
}
export async function deleteSession(tokenHash){
 if(!tokenHash)return;
 await ensureSchema();
 await sql()`DELETE FROM sessions WHERE token_hash=${tokenHash}`;
}
export async function getOptions(){
 await ensureSchema();
 const r=await sql()`SELECT id,name,category,color,initials,enabled,custom,
   account,instructions,qr_image,icon_image,fee_percent,fee_fixed
   FROM payment_options ORDER BY sort,id`;
 return r.map(o=>({id:o.id,name:o.name,category:o.category,color:o.color,
  initials:o.initials||'',enabled:!!o.enabled,custom:!!o.custom,
  account:o.account||'',instructions:o.instructions||'',
  qrImage:o.qr_image||'',iconImage:o.icon_image||'',
  feePercent:Number(o.fee_percent)||0,feeFixed:Number(o.fee_fixed)||0}));
}
export async function replaceOptions(options){
 await ensureSchema();
 const q=sql();
 // One transaction (single round-trip): fast, and a failure can never
 // leave the table deleted/half-written (the old delete + 24 sequential
 // inserts looked like endless "processing" on slow connections).
 const queries=[q`DELETE FROM payment_options`];
 options.forEach((o,i)=>{
  queries.push(q`INSERT INTO payment_options(id,name,category,color,initials,enabled,custom,sort,account,instructions,qr_image,icon_image,fee_percent,fee_fixed)
    VALUES(${o.id},${o.name},${o.category},${o.color},${o.initials||''},${!!o.enabled},${!!o.custom},${i},${o.account||''},${o.instructions||''},${o.qrImage||''},${o.iconImage||''},${Number(o.feePercent)||0},${Math.round(Number(o.feeFixed)||0)})`);
 });
 await q.transaction(queries);
 return getOptions();
}
export {pub as publicUser};

// ---- checkout payments (pending → verified/rejected by admin) ----
const pubPayment=r=>r?{id:r.id,orderId:r.order_id,amount:r.amount,
 fee:Number(r.fee)||0,total:Number(r.total)||r.amount,
 method:r.method,trxid:r.trxid,status:r.status,
 customerName:r.customer_name||'',customerPhone:r.customer_phone||'',
 customerEmail:r.customer_email||'',returnUrl:r.return_url||'',
 note:r.note||'',verifiedBy:r.verified_by||'',
 createdAt:r.created_at,updatedAt:r.updated_at}:null;
export async function findPaymentByTrxId(trxid){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payments WHERE trxid=${trxid}`;
 return pubPayment(r[0]);
}
export async function createPayment(pay){
 await ensureSchema();
 await sql()`INSERT INTO payments(id,order_id,amount,method,trxid,status,fee,total,
   customer_name,customer_phone,customer_email,return_url)
  VALUES(${pay.id},${pay.orderId},${pay.amount},${pay.method},${pay.trxid},'pending',${pay.fee||0},${pay.total||pay.amount},
   ${pay.customerName||''},${pay.customerPhone||''},${pay.customerEmail||''},${pay.returnUrl||''})`;
 return findPaymentById(pay.id);
}
export async function findPaymentById(id){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payments WHERE id=${id}`;
 return pubPayment(r[0]);
}
export async function findPaymentByOrder(orderId){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payments WHERE order_id=${orderId}
   ORDER BY created_at DESC LIMIT 1`;
 return pubPayment(r[0]);
}
export async function listPayments(limit=100){
 await ensureSchema();
 const r=await sql()`SELECT * FROM payments ORDER BY created_at DESC LIMIT ${limit}`;
 return r.map(pubPayment);
}
export async function setPaymentStatus(id,status,verifiedBy,note=''){
 await ensureSchema();
 const r=await sql()`UPDATE payments SET status=${status},verified_by=${verifiedBy},
   note=${note},updated_at=now() WHERE id=${id} RETURNING *`;
 return pubPayment(r[0]);
}

// ---- site settings (merchant/support/default returnUrl) ----
export const DEFAULT_SETTINGS={merchantName:'',
 supportPhone:'',supportEmail:'',defaultReturnUrl:''};
export async function getSettings(){
 await ensureSchema();
 const r=await sql()`SELECT key,value FROM settings`;
 const out={...DEFAULT_SETTINGS};
 for(const row of r)if(row.key in out)out[row.key]=row.value;
 return out;
}
export async function saveSettings(patch){
 const clean={};
 for(const k of Object.keys(DEFAULT_SETTINGS))
  if(typeof patch?.[k]==='string')clean[k]=patch[k].trim().slice(0,300);
 await ensureSchema();
 for(const [k,v] of Object.entries(clean))
  await sql()`INSERT INTO settings(key,value) VALUES(${k},${v})
    ON CONFLICT(key) DO UPDATE SET value=${v}`;
 return getSettings();
}
