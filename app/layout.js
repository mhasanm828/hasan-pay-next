import './globals.css';
export const metadata={
 title:'Hasan Pay — সব পেমেন্ট, এক ড্যাশবোর্ডে (Test Mode)',
 description:'bKash, Nagad, Rocket, Upay পেমেন্ট লিংক, ইনভয়েস ও webhook automation-এর self-hosted prototype. Test mode only — no real money.',
};
export default function RootLayout({children}){
 return(<html lang="bn"><head>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@500;600;700;800&display=swap" rel="stylesheet"/>
 </head><body>{children}</body></html>);
}
