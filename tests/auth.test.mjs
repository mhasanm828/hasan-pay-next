import test from 'node:test'; import assert from 'node:assert/strict';
import {validateSignup,validateLogin,passwordStrength,isValidPhone,normalizePhone} from '../lib/auth.js';
const good={name:'Md Hasan Mahmud',business:'Marketing Fest',email:'Hasan@Example.com',
 phone:'01723477809',password:'HasanPay2026',confirm:'HasanPay2026',agree:true};
test('signup happy path normalises email/phone',()=>{
 const v=validateSignup(good); assert.equal(v.ok,true);
 assert.equal(v.value.email,'hasan@example.com');
 assert.equal(v.value.phone,'01723477809');});
test('signup rejects bad fields',()=>{
 for(const patch of [{name:'Ab'},{business:''},{email:'nope'},{phone:'01234'},
  {password:'weak',confirm:'weak'},{confirm:'Other2026x'},{agree:false}]){
  assert.equal(validateSignup({...good,...patch}).ok,false,JSON.stringify(patch));}});
test('password strength scoring',()=>{
 assert.equal(passwordStrength('abc').ok,false);
 assert.equal(passwordStrength('HasanPay2026').ok,true);
 assert.ok(passwordStrength('HasanPay#2026!').score>=4);});
test('bd phone formats',()=>{
 assert.equal(normalizePhone('+8801723477809'),'01723477809');
 assert.equal(isValidPhone('8801723477809'),true);
 assert.equal(isValidPhone('01223477809'),false);});
test('login validation',()=>{
 assert.equal(validateLogin({email:'a@b.com',password:'x'}).ok,true);
 assert.equal(validateLogin({email:'bad',password:''}).ok,false);});
