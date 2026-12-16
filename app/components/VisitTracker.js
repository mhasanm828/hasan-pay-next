'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
export default function VisitTracker(){
 const path=usePathname();
 useEffect(()=>{
  try{
   let vid=localStorage.getItem('hp_vid');
   if(!vid){vid=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('hp_vid',vid);}
   fetch('/api/visit',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({vid,path}),keepalive:true}).catch(()=>{});
  }catch{}
 },[path]);
 return null;
}
