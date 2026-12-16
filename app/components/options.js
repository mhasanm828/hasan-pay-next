'use client';
import {DEFAULT_OPTIONS,mergeOptions} from '../../lib/options';
const KEY='hasanpay_payment_options_v1';
export function loadOptions(){
 try{return mergeOptions(JSON.parse(localStorage.getItem(KEY)||'null'));}
 catch{return DEFAULT_OPTIONS.map(x=>({...x}));}
}
export function saveOptions(options){
 try{localStorage.setItem(KEY,JSON.stringify(options));}catch{}
}
export function resetOptions(){
 try{localStorage.removeItem(KEY);}catch{}
 return DEFAULT_OPTIONS.map(x=>({...x}));
}
