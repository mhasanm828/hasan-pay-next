import Link from 'next/link';
const P={
 card:'M2 8a2 2 0 012-2h16a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2z M2 10h20',
 bolt:'M13 2L4 14h6l-1 8 9-12h-6z',
 link:'M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1.5 1.5M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7L12.5 18.5',
 doc:'M7 3h7l5 5v13H7z M14 3v5h5 M10 13h6M10 17h6',
 chart:'M4 20V10M10 20V4M16 20v-8M22 20H2',
 shield:'M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6z M9 12l2 2 4-4',
 plug:'M9 3v6M15 3v6M6 9h12v3a6 6 0 01-12 0z M12 18v3',
 grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
 swap:'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
 tag:'M3 12V4h8l9 9-8 8z M7.5 7.5h.01',
 users:'M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8zM22 20v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
 gear:'M12 15a3 3 0 100-6 3 3 0 000 6z M19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14 3h-4l-.5 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 002 1.2L10 21h4l.5-2.6a7 7 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
 check:'M4 12.5l5 5L20 6.5',
 mail:'M3 6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2z M3 7l9 6 9-6',
 alert:'M12 3l10 17H2z M12 10v5 M12 18.2h.01',
 wallet:'M3 7a2 2 0 012-2h13a1 1 0 011 1v2 M3 7v11a2 2 0 002 2h15a1 1 0 001-1v-8a1 1 0 00-1-1H5a2 2 0 01-2-2z M16.5 14.5h.01',
 eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z M12 15a3 3 0 100-6 3 3 0 000 6z',
 eyeOff:'M3 3l18 18 M10.6 5.2A10.8 10.8 0 0112 5c6.5 0 10 7 10 7a17.5 17.5 0 01-3.2 3.7 M6.6 6.9C3.9 8.7 2 12 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1 M9.9 9.9a3 3 0 104.2 4.2',
};
export function Icon({n,size=22}){return(<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]||P.card}/></svg>)}
export const GATEWAYS=[['bKash','#e2136e'],['Nagad','#f6921e'],['Rocket','#8c3494'],['Upay','#d9a400'],['SSLCommerz','#1b4f9c'],['Stripe','#635bff']];
export const METHOD_COLOR={bKash:'#e2136e',Nagad:'#e07b12',Rocket:'#8c3494',Upay:'#b8860b',SSLCommerz:'#1b4f9c',Stripe:'#635bff'};
const BUILTIN_ICONS={visa:'svg',mastercard:'svg',amex:'svg',bkash:'svg','bkash-merchant':'svg',nagad:'svg',rocket:'svg',upay:'svg',cellfin:'svg',mcash:'svg',tap:'svg',okwallet:'svg',pocket:'svg',pathaopay:'svg',nexuspay:'svg',brac:'svg',city:'svg',ebl:'svg',dbbl:'svg',banglaqr:'svg',gpay:'svg',applepay:'svg',paypal:'svg',sslcommerz:'svg',stripe:'svg'};
export function MethodIcon({option,size=44}){
 const src=option?.iconImage||(BUILTIN_ICONS[option?.id]?'/icons/'+option.id+'.'+BUILTIN_ICONS[option.id]:'');
 if(src)return(<img src={src} alt={option.name+' icon'} width={size} height={size} style={{borderRadius:12,objectFit:'contain',background:'#fff',border:'1px solid #e3eaf2',padding:4,boxSizing:'border-box'}}/>);
 return(<span className="pay-badge" aria-hidden="true" style={{background:option?.color||'#067647',width:size,height:size,fontSize:size>40?17:13}}>{option?.initials||option?.name?.[0]||'?'}</span>);}
