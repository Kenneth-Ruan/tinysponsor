import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <nav className="border-b border-[#2a2d3a] px-6 py-4 flex items-center justify-between">
        <span className="font-black text-xl text-white">TinySponsor</span>
        <div className="flex gap-3">
          <Link href="/auth/login" className="btn-secondary">Log in</Link>
          <Link href="/auth/signup" className="btn-primary">Get started</Link>
        </div>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto px-6 py-20 text-center">
        <div className="inline-block bg-indigo-600/10 border border-indigo-600/20 text-indigo-400 text-xs px-3 py-1 rounded-full mb-6">
          Self-serve ads for indie sites
        </div>
        <h1 className="text-5xl font-black text-white leading-tight mb-6">
          Monetize your site with<br />direct sponsorships
        </h1>
        <p className="text-slate-400 text-lg mb-10 max-w-xl mx-auto">
          Add ad slots to your site. Sponsors book directly, pay via Stripe, and ads go live automatically after your approval.
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <Link href="/auth/signup" className="btn-primary text-base px-6 py-3">Start as Publisher</Link>
          <Link href="/auth/signup?role=sponsor" className="btn-secondary text-base px-6 py-3">I&apos;m a Sponsor</Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 text-left">
          {[
            { title: 'Create ad slots', desc: 'Register your site, define slot sizes, set your price per day and booking window.' },
            { title: 'Sponsors book & pay', desc: 'They pick dates, upload their image + link, and pay via Stripe. No back-and-forth.' },
            { title: 'You approve, it goes live', desc: 'Review the ad, approve in one click. Reject = automatic refund. Auto-approves after 48h.' },
          ].map(({ title, desc }) => (
            <div key={title} className="card">
              <h3 className="font-bold text-white mb-2">{title}</h3>
              <p className="text-sm text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
