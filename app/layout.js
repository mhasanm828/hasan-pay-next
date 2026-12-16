import './globals.css';
const site=process.env.NEXT_PUBLIC_SITE_URL||'https://hasan-pay-next.vercel.app';
export const metadata={
 metadataBase:new URL(site),
 title:{default:'Hasan Pay — সব পেমেন্ট, এক ড্যাশবোর্ডে (Test Mode)',template:'%s · Hasan Pay'},
 description:'bKash, Nagad, Rocket, Upay পেমেন্ট লিংক, ইনভয়েস ও webhook automation-এর self-hosted prototype. Test mode only — no real money.',
 applicationName:'Hasan Pay', authors:[{name:'Md Hasan Mahmud'}],
 keywords:['payment gateway Bangladesh','bKash','Nagad','payment link','webhook','Marketing Fest'],
 alternates:{canonical:'/'},
 openGraph:{type:'website',locale:'bn_BD',siteName:'Hasan Pay',url:'/',
  title:'Hasan Pay — সব পেমেন্ট, এক ড্যাশবোর্ডে',description:'Self-hosted payment automation prototype (test mode).',
  images:[{url:'/og.svg',width:1200,height:630,alt:'Hasan Pay — test mode payment dashboard'}]},
 twitter:{card:'summary_large_image',title:'Hasan Pay (Test Mode)',description:'সব পেমেন্ট, এক ড্যাশবোর্ডে — test mode prototype.',images:['/og.svg']},
 robots:{index:true,follow:true},
};
export const viewport={width:'device-width',initialScale:1,themeColor:'#07182e'};
export default function RootLayout({children}){
 return(<html lang="bn"><head>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@500;600;700;800&display=swap" rel="stylesheet"/>
 </head><body><a className="skip-link" href="#main">মূল কনটেন্টে যান</a>{children}</body></html>);
}
