import Link from 'next/link';
import {Icon,GATEWAYS,METHOD_COLOR} from './components/ui';
import {Logo} from './components/Logo';

const FEATS=[
 ['plug','Plugin Gateways','প্রতিটা পেমেন্ট মেথড আলাদা মডিউল — নতুন গেটওয়ে যোগ বা বন্ধ করা এক ক্লিকে।'],
 ['link','Payment Links','লিংক বানিয়ে WhatsApp বা Facebook-এ পাঠান, কাস্টমার নিজেই পেমেন্ট শেষ করবে।'],
 ['doc','Invoices','জমা হওয়া পেমেন্টের তালিকা ও অবস্থা — সব এক জায়গা থেকে ট্র্যাক করুন।'],
 ['bolt','Webhook','পেমেন্ট জমা হলে আপনার সাইটে webhook যাবে, verify করে confirm করবেন।'],
 ['chart','Reports','আসল পেমেন্ট থেকে আয়ের হিসাব — এক নজরেই পরিষ্কার।'],
 ['shield','Security','Database login, httpOnly session cookie আর rate limit — PIN/OTP কখনো চাওয়া হয় না।'],
];

export default function Home(){
 return(<div>
  <header className="header"><div className="wrap header-in">
   <Logo/>
   <nav className="nav" aria-label="প্রধান নেভিগেশন">
    <a href="#features">Features</a><a href="#how">কীভাবে কাজ করে</a><a href="#api">Developer API</a>
    <Link href="/login">Login</Link>
    <Link className="btn sm" href="/signup">Sign Up</Link>
   </nav>
  </div></header>

  <main id="main"><section className="hero"><div className="wrap hero-grid">
   <div>
    <span className="eyebrow"><Icon n="shield" size={16}/> Self-hosted Payment Automation</span>
    <h1>সব পেমেন্ট,<br/><span className="hl">এক ড্যাশবোর্ডে</span></h1>
    <p className="lead">bKash, Nagad, Rocket আর Upay — পেমেন্ট লিংক, ইনভয়েস, ট্রানজেকশন আর webhook automation, সব আপনার নিজের সার্ভারে।</p>
    <div className="hero-cta">
     <Link className="btn gold" href="/signup">ফ্রি Account খুলুন</Link>
     <Link className="btn ghost" href="/login">Admin Login</Link>
    </div>
    <p className="hero-note">Marketing Fest-এর রেজিস্ট্রেশন ও স্টল বুকিং পেমেন্টের জন্য ব্যবহার হচ্ছে।</p>
   </div>
   <div className="mock" aria-label="Dashboard">
    <div className="mock-head"><b>Dashboard</b><span className="badge paid">Database</span></div>
    <div className="empty" style={{marginTop:16}}>
     <b>আপনার আসল হিসাব এখানে আসবে</b><br/>
     Login করার পর নিজের পেমেন্ট, pending তালিকা আর payment option
     ড্যাশবোর্ডে দেখতে পাবেন।<br/><br/>
     <Link className="btn sm" href="/login">Login করুন</Link>
    </div>
   </div>
  </div></section>

  <section className="section" style={{paddingBottom:8}}>
   <div className="wrap">
    <div className="sec-head"><span className="kicker">Gateways</span>
     <h2>যেসব মেথডে পেমেন্ট নেওয়া যাবে</h2>
     <p>Admin Panel থেকে প্রতিটা মেথডের নম্বর/QR বসিয়ে চালু বা বন্ধ করা যায়।</p></div>
    <div className="gw-strip">{GATEWAYS.map(([n,c])=>(
     <span className="gw" key={n}><i style={{background:c}}/>{n}</span>))}</div>
   </div>
  </section>

  <section className="section alt" id="features"><div className="wrap">
   <div className="sec-head"><span className="kicker">Features</span>
    <h2>পেমেন্ট ব্যবস্থাপনার সবকিছু</h2>
    <p>ছোট ব্যবসা, ইভেন্ট রেজিস্ট্রেশন কিংবা অনলাইন কোর্স — এক প্যানেলেই পুরো হিসাব।</p></div>
   <div className="grid">{FEATS.map(([ic,t,d])=>(
    <div className="card feat" key={t}><div className="ic"><Icon n={ic} size={25}/></div>
     <h3>{t}</h3><p>{d}</p></div>))}</div>
  </div></section>

  <section className="section" id="how"><div className="wrap">
   <div className="sec-head"><span className="kicker">How it works</span>
    <h2>তিন ধাপে পেমেন্ট সম্পন্ন</h2></div>
   <div className="steps">
    <div className="card step"><h3>পেমেন্ট লিংক তৈরি</h3>
     <p>অ্যাডমিন প্যানেল থেকে amount দিয়ে লিংক বানান, অথবা API দিয়ে অর্ডার তৈরি করুন।</p></div>
    <div className="card step"><h3>কাস্টমার পেমেন্ট করে</h3>
     <p>Checkout পেজে bKash/Nagad/Rocket/Upay বেছে Send Money করে TrxID দিলেই যাচাই শুরু।</p></div>
    <div className="card step"><h3>Verify ও কনফার্মেশন</h3>
     <p>মূল ওয়েবসাইট TrxID verify করে registration confirm করে; চাইলে webhook-ও পাঠানো হয়।</p></div>
   </div>
  </div></section>

  <section className="section alt" id="api"><div className="wrap split">
   <div>
    <span className="kicker" style={{color:'#067647',fontWeight:800,letterSpacing:'.12em',textTransform:'uppercase',fontSize:13}}>Developer API</span>
    <h2 style={{fontSize:'clamp(28px,3.4vw,38px)',margin:'10px 0'}}>এক redirect-এই checkout</h2>
    <p style={{color:'#5b6b7c',fontSize:17}}>আপনার ওয়েবসাইটের ফর্ম থেকে amount আর order ID দিয়ে redirect করলেই customer এই checkout-এ আসবে।</p>
    <p style={{color:'#5b6b7c'}}>আসল টাকা নিতে bKash/Nagad merchant API বা লাইসেন্সপ্রাপ্ত গেটওয়ে (SSLCommerz/PortPos) লাগবে — এটি সেই কাঠামোর কার্যকর প্রোটোটাইপ।</p>
    <Link className="btn dark" href="/signup">Merchant Sign Up →</Link>
   </div>
   <pre className="code">{`আপনার ওয়েবসাইট থেকে redirect করুন:

https://your-pay-domain/checkout
  ?amount=999
  &orderId=REG-123
  &merchant=Marketing Fest
  &returnUrl=https://your-site/payment-return

পেমেন্ট জমা হলে customer ফিরবে:
returnUrl?status=pending&orderId=REG-123`}</pre>
  </div></section>

  <section className="section"><div className="wrap">
   <div className="cta">
    <h2>Marketing Fest-এর পেমেন্ট, এবার অটোমেটেড</h2>
    <p>ফর্ম পূরণের পর customer সরাসরি এই checkout-এ আসবে, পেমেন্ট করে আবার মূল ওয়েবসাইটে ফিরে যাবে — verify করে confirm করা হবে।</p>
    <Link className="btn gold" href="/signup">Merchant Sign Up</Link>
   </div>
  </div></section>

  </main><footer className="footer"><div className="wrap">
   <div className="footer-grid">
    <div><Logo/><p style={{maxWidth:300}}>বাংলাদেশের মোবাইল ব্যাংকিংয়ের জন্য self-hosted payment automation।</p></div>
    <div><h4>Product</h4><a href="#features">Features</a><a href="#how">How it works</a><Link href="/login">Admin Login</Link></div>
    <div><h4>Panel</h4><Link href="/admin">Admin Panel</Link><Link href="/login">Login</Link><Link href="/signup">Sign Up</Link><a href="#api">Developer API</a></div>
    <div><h4>Projects</h4><a href="https://www.nubd.site">NU BD</a><a href="https://marketing-fest.bmcollege.site">Marketing Fest</a><a href="https://bmcollege.site">BM College</a></div>
   </div>
   <div className="footer-bottom">
    <span>Hasan Pay © 2026 · Md Hasan Mahmud</span>
    <span>Hosted checkout · Database-backed admin</span>
   </div>
  </div></footer>
 </div>);
}
