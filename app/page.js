import Link from 'next/link';
import {Icon,Logo,GATEWAYS,METHOD_COLOR} from './components/ui';

const FEATS=[
 ['plug','Plugin Gateways','প্রতিটা পেমেন্ট মেথড আলাদা মডিউল — নতুন গেটওয়ে যোগ বা বন্ধ করা এক ক্লিকে।'],
 ['link','Payment Links','লিংক বানিয়ে WhatsApp বা Facebook-এ পাঠান, কাস্টমার নিজেই পেমেন্ট শেষ করবে।'],
 ['doc','Invoices','ইনভয়েস তৈরি, পাঠানো আর পেমেন্টের অবস্থা — সব এক জায়গা থেকে ট্র্যাক করুন।'],
 ['bolt','Webhook Automation','পেমেন্ট সফল হলেই আপনার সাইটে signed webhook যাবে, অর্ডার অটো-কনফার্ম হবে।'],
 ['chart','Reports','আজ, সপ্তাহ আর মাসের আয়; সফল-ব্যর্থ হার — এক নজরেই পরিষ্কার হিসাব।'],
 ['shield','API Keys & Security','Merchant API key, webhook secret আর rate limit — প্রতিটা রিকোয়েস্ট যাচাই করা।'],
];
const DEMO_TX=[
 ['ORD-1001',500,'bKash','paid'],['ORD-1002',1250,'Nagad','paid'],
 ['ORD-1003',300,'bKash','pending'],['ORD-1004',999,'Rocket','paid'],
];

export default function Home(){
 return(<div>
  <div className="testbar">TEST MODE — এটি প্রোটোটাইপ ডেমো, এখানে আসল টাকা লেনদেন হয় না</div>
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
     <Link className="btn ghost" href="/checkout?amount=2500">Checkout টেস্ট করুন</Link>
    </div>
    <p className="hero-note">Marketing Fest-এর রেজিস্ট্রেশন ও স্টল বুকিং পেমেন্টের জন্য তৈরি হচ্ছে।</p>
   </div>
   <div className="mock" aria-label="Dashboard preview (demo data)">
    <div className="mock-head"><b>Dashboard</b><span className="badge pending">Demo data</span></div>
    <div className="mock-stats">
     <div className="mock-stat"><span>আজকের আয়</span><b>৳2,749</b></div>
     <div className="mock-stat"><span>সফল পেমেন্ট</span><b>3</b></div>
     <div className="mock-stat"><span>Pending</span><b>1</b></div>
    </div>
    <div className="bars">{[35,55,30,70,48,88,64].map((h,i)=><i key={i} className={i%3===2?'dim':''} style={{height:h+'%'}}/>)}</div>
    <table><caption className="sr-only">Demo transactions</caption><tbody>{DEMO_TX.map(t=>(
     <tr key={t[0]}><td><code>{t[0]}</code></td>
      <td className="method" style={{color:METHOD_COLOR[t[2]]}}>{t[2]}</td>
      <td>৳{t[1].toLocaleString()}</td>
      <td><span className={'badge '+t[3]}>{t[3]}</span></td></tr>))}
    </tbody></table>
   </div>
  </div></section>

  <section className="section" style={{paddingBottom:8}}>
   <div className="wrap">
    <div className="sec-head"><span className="kicker">Gateways</span>
     <h2>যেসব মেথডে পেমেন্ট নেওয়া যাবে</h2>
     <p>মোবাইল ব্যাংকিং থেকে কার্ড — merchant API বসালেই প্রতিটা মেথড চালু হবে।</p></div>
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
    <div className="card step"><h3>অটো কনফার্মেশন</h3>
     <p>TrxID মিললেই পেমেন্ট paid, webhook আপনার সাইটে পৌঁছে অর্ডার কনফার্ম করে দেয়।</p></div>
   </div>
  </div></section>

  <section className="section alt" id="api"><div className="wrap split">
   <div>
    <span className="kicker" style={{color:'#067647',fontWeight:800,letterSpacing:'.12em',textTransform:'uppercase',fontSize:13}}>Developer API</span>
    <h2 style={{fontSize:'clamp(28px,3.4vw,38px)',margin:'10px 0'}}>এক API কলেই checkout তৈরি</h2>
    <p style={{color:'#5b6b7c',fontSize:17}}>আপনার ওয়েবসাইট থেকে amount আর order ID পাঠালেই checkout লিংক ফেরত আসবে। পেমেন্ট শেষ হলে signed webhook-এ খবর পৌঁছে যাবে।</p>
    <p style={{color:'#5b6b7c'}}>আসল টাকা নিতে bKash/Nagad merchant API বা লাইসেন্সপ্রাপ্ত গেটওয়ে (SSLCommerz/PortPos) লাগবে — এটি সেই কাঠামোর কার্যকর প্রোটোটাইপ।</p>
    <Link className="btn dark" href="/checkout?amount=500">Live checkout demo →</Link>
   </div>
   <pre className="code">{`POST /api/payments
x-api-key: sk_test_••••••••
Content-Type: application/json

{
  "amount": 2500,
  "orderId": "STALL-001",
  "method": "bKash"
}

→ 200 OK
{ "status": "paid",
  "checkoutUrl": "/checkout?amount=2500" }`}</pre>
  </div></section>

  <section className="section"><div className="wrap">
   <div className="cta">
    <h2>Marketing Fest-এর পেমেন্ট, এবার অটোমেটেড</h2>
    <p>রেজিস্ট্রেশন আর স্টল বুকিংয়ের টাকা যাচাই এখন ম্যানুয়াল — এই সিস্টেম চালু হলে TrxID মিললেই অটো-কনফার্ম। বর্তমানে test mode-এ যাচাই চলছে।</p>
    <Link className="btn gold" href="/signup">Merchant Sign Up</Link>
   </div>
  </div></section>

  </main><footer className="footer"><div className="wrap">
   <div className="footer-grid">
    <div><Logo/><p style={{maxWidth:300}}>বাংলাদেশের মোবাইল ব্যাংকিংয়ের জন্য self-hosted payment automation — test mode prototype।</p></div>
    <div><h4>Product</h4><a href="#features">Features</a><a href="#how">How it works</a><Link href="/checkout">Checkout Demo</Link></div>
    <div><h4>Panel</h4><Link href="/admin">Admin Panel</Link><Link href="/login">Login</Link><Link href="/signup">Sign Up</Link><a href="#api">Developer API</a></div>
    <div><h4>Projects</h4><a href="https://www.nubd.site">NU BD</a><a href="https://marketing-fest.bmcollege.site">Marketing Fest</a><a href="https://bmcollege.site">BM College</a></div>
   </div>
   <div className="footer-bottom">
    <span>Hasan Pay © 2026 · Md Hasan Mahmud</span>
    <span>Test Mode — no real transactions</span>
   </div>
  </div></footer>
 </div>);
}
