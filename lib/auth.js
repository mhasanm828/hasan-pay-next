// Merchant auth validation (database-backed).
// Production must replace this with a server-side auth provider + database;
// passwords must never be stored in the browser in a real deployment.

export const normalizeEmail=(v)=>String(v||'').trim().toLowerCase();
export const isValidEmail=(v)=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(v));
// Bangladesh mobile: 01[3-9] + 8 digits (optional +880 prefix)
export function normalizePhone(v){
 const d=String(v||'').replace(/[\s-]/g,'');
 if(/^\+8801[3-9]\d{8}$/.test(d)) return '0'+d.slice(4);
 if(/^8801[3-9]\d{8}$/.test(d)) return '0'+d.slice(3);
 return d;
}
export const isValidPhone=(v)=>/^01[3-9]\d{8}$/.test(normalizePhone(v));

export function passwordStrength(pw){
 const p=String(pw||''); let score=0;
 if(p.length>=8)score++; if(p.length>=12)score++;
 if(/[a-z]/.test(p)&&/[A-Z]/.test(p))score++;
 if(/\d/.test(p))score++; if(/[^A-Za-z0-9]/.test(p))score++;
 const label=['খুব দুর্বল','দুর্বল','মোটামুটি','ভালো','শক্তিশালী','খুব শক্তিশালী'][score];
 return {score,max:5,label,ok:p.length>=8&&score>=3};
}

export function validateSignup(f={}){
 const errors={};
 const name=String(f.name||'').trim(), business=String(f.business||'').trim();
 const email=normalizeEmail(f.email), phone=normalizePhone(f.phone);
 if(name.length<3)errors.name='আপনার নাম কমপক্ষে ৩ অক্ষর হতে হবে';
 if(business.length<2)errors.business='ব্যবসা / প্রতিষ্ঠানের নাম দিন';
 if(!isValidEmail(email))errors.email='সঠিক email দিন (যেমন: you@example.com)';
 if(f.phone&&String(f.phone).trim()&&!isValidPhone(phone))errors.phone='সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';
 if(!passwordStrength(f.password).ok)errors.password='Password কমপক্ষে ৮ অক্ষর, বড়-ছোট হাতের অক্ষর ও সংখ্যাসহ দিন';
 if(f.password!==f.confirm)errors.confirm='দুটি password মিলছে না';
 if(!f.agree)errors.agree='শর্তাবলীতে সম্মতি দিতে হবে';
 return {ok:Object.keys(errors).length===0,errors,
  value:{name,business,email,phone:f.phone?phone:''}};
}

export function validateLogin(f={}){
 const errors={}; const email=normalizeEmail(f.email);
 if(!isValidEmail(email))errors.email='সঠিক email দিন';
 if(String(f.password||'').length<1)errors.password='Password দিন';
 return {ok:Object.keys(errors).length===0,errors,value:{email}};
}
