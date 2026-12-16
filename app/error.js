'use client';
export default function Error({reset}){return(<main id="main" className="center-page"><div className="card state-card" role="alert">
 <p className="kicker-green">Error</p><h1>কিছু একটা ভুল হয়েছে</h1>
 <p style={{color:'#5b6b7c'}}>আবার চেষ্টা করুন। সমস্যা থাকলে পেজটি reload করুন।</p>
 <button className="btn" onClick={()=>reset()}>আবার চেষ্টা করুন</button></div></main>);}
