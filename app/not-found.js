import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="pay-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="pay-shell" style={{ textAlign: 'center', maxWidth: 480, width: '100%' }}>
        <div style={{ fontSize: 56, fontWeight: 800, color: 'var(--navy)', lineHeight: 1 }}>404</div>
        <h1 style={{ margin: '12px 0 6px' }}>পেজটি পাওয়া যায়নি</h1>
        <p style={{ color: '#5b6b7c', margin: '0 0 18px' }}>
          আপনি যে লিংকে এসেছেন সেটা নেই বা বদলে গেছে।<br />
          The page you are looking for does not exist.
        </p>
        <Link href="/" className="btn" style={{ display: 'inline-block', textDecoration: 'none' }}>
          Hasan Pay হোমে যান
        </Link>
        <p style={{ color: '#8a97a5', fontSize: 13, marginTop: 16 }}>Powered by Hasan Pay</p>
      </div>
    </main>
  );
}
