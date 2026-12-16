'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {fetchMe} from './auth';
import {logoHref} from '../../lib/nav';
// Logo click: logged in -> Dashboard, logged out -> Home. Never logs out.
export function Logo({dark=false}){
 const [href,setHref]=useState('/');
 useEffect(()=>{let on=true;fetchMe().then(({user})=>{if(on)setHref(logoHref(user));});return()=>{on=false};},[]);
 return(<Link href={href} className="logo" aria-label={href==='/admin'?'Hasan Pay Dashboard':'Hasan Pay Home'} style={dark?{color:'#07182e'}:undefined}>
  <span className="logo-mark"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 012-2h13a1 1 0 011 1v2 M3 7v11a2 2 0 002 2h15a1 1 0 001-1v-8a1 1 0 00-1-1H5a2 2 0 01-2-2z M16.5 14.5h.01"/></svg></span>
  <span>Hasan<em>Pay</em></span></Link>);}
