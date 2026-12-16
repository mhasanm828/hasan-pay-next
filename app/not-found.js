import Link from 'next/link';
export const metadata={title:'পেজ পাওয়া যায়নি'};
export default function NotFound(){return(<main id="main" className="center-page"><div className="card state-card">
 <p className="kicker-green">404</p><h1>পেজটি পাওয়া যায়নি</h1>
 <p style={{color:'#5b6b7c'}}>লিংকটি ভুল হতে পারে, অথবা পেজটি সরানো হয়েছে।</p>
 <Link className="btn" href="/">হোমে ফিরুন</Link></div></main>);}
