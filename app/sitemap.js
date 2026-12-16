export default function sitemap(){const s=process.env.NEXT_PUBLIC_SITE_URL||'https://hasan-pay-next.vercel.app';
 return ['','/checkout','/login','/signup'].map(p=>({url:s+p,changeFrequency:'monthly',priority:p?0.6:1}));}
