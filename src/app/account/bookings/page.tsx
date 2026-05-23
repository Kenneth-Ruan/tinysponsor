import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { Booking } from '@/types';

const STATUS_STYLE: Record<string, string> = {
  pending_payment:  'bg-slate-800 text-slate-400',
  pending_approval: 'bg-yellow-900/30 text-yellow-400',
  approved:         'bg-blue-900/30 text-blue-400',
  rejected:         'bg-red-900/30 text-red-400',
  live:             'bg-green-900/30 text-green-400',
  expired:          'bg-slate-800 text-slate-500',
};

export default async function SponsorBookingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: bookings } = await supabase
    .from('bookings')
    .select('*, ad_slot:ad_slots(name, width, height, site:sites(name, domain))')
    .eq('sponsor_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <div className="min-h-screen">
      <nav className="border-b border-[#2a2d3a] px-6 py-4 flex items-center justify-between">
        <span className="font-black text-xl text-white">TinySponsor</span>
        <div className="text-sm text-slate-400">My Ad Bookings</div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-black text-white mb-8">My Bookings</h1>
        {bookings && bookings.length > 0 ? (
          <div className="space-y-4">
            {(bookings as Booking[]).map((b) => (
              <div key={b.id} className="card flex gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image_url} alt="ad" className="w-20 h-14 object-cover rounded border border-[#2a2d3a] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white text-sm">{b.ad_slot?.name} on {b.ad_slot?.site?.name}</p>
                      <p className="text-xs text-slate-500">{b.start_date} → {b.end_date} · ${b.total_amount}</p>
                      <a href={b.dest_url} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-indigo-400 hover:text-indigo-300 truncate block">{b.dest_url}</a>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${STATUS_STYLE[b.status] ?? ''}`}>
                      {b.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card text-center py-16">
            <p className="text-slate-400 mb-4">No bookings yet.</p>
            <Link href="/" className="btn-primary">Browse ad slots</Link>
          </div>
        )}
      </main>
    </div>
  );
}
