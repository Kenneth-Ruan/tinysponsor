import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { AdSlot, Booking } from '@/types';

export default async function SitePage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: site } = await supabase
    .from('sites')
    .select('*')
    .eq('id', siteId)
    .eq('publisher_id', user.id)
    .single();
  if (!site) notFound();

  const { data: slots } = await supabase
    .from('ad_slots')
    .select('*')
    .eq('site_id', siteId)
    .order('created_at', { ascending: true });

  const slotIds = (slots ?? []).map((s: AdSlot) => s.id);
  const { data: pendingBookings } = slotIds.length > 0
    ? await supabase
        .from('bookings')
        .select('*, ad_slot:ad_slots(name)')
        .in('slot_id', slotIds)
        .eq('status', 'pending_approval')
        .order('created_at', { ascending: false })
    : { data: [] };

  return (
    <div className="min-h-screen">
      <nav className="border-b border-[#2a2d3a] px-6 py-4 flex items-center gap-3">
        <Link href="/dashboard" className="text-slate-400 hover:text-white text-sm font-semibold">Dashboard</Link>
        <span className="text-[#2a2d3a]">/</span>
        <span className="text-white text-sm font-semibold">{site.name}</span>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-10">
        {/* Pending approvals */}
        {pendingBookings && pendingBookings.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-white mb-4">
              Pending Approval <span className="ml-2 bg-yellow-500/20 text-yellow-400 text-xs px-2 py-0.5 rounded-full">{pendingBookings.length}</span>
            </h2>
            <div className="space-y-3">
              {(pendingBookings as Booking[]).map((b) => (
                <div key={b.id} className="card flex items-center justify-between gap-4">
                  <div className="flex gap-4 items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={b.image_url} alt="ad preview" className="w-16 h-10 object-cover rounded border border-[#2a2d3a]" />
                    <div>
                      <p className="text-sm font-semibold text-white">{b.sponsor_name || b.sponsor_email}</p>
                      <p className="text-xs text-slate-500">{b.start_date} → {b.end_date} · ${b.total_amount}</p>
                      <a href={b.dest_url} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-indigo-400 hover:text-indigo-300">{b.dest_url}</a>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Link href={`/dashboard/slots/${b.slot_id}/bookings/${b.id}/approve`} className="btn-success text-xs">Approve</Link>
                    <Link href={`/dashboard/slots/${b.slot_id}/bookings/${b.id}/reject`} className="btn-danger text-xs">Reject</Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Ad Slots */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white">Ad Slots</h2>
            <Link href={`/dashboard/sites/${siteId}/slots/new`} className="btn-primary text-sm">+ New Slot</Link>
          </div>
          {slots && slots.length > 0 ? (
            <div className="grid gap-4">
              {(slots as AdSlot[]).map((slot) => (
                <div key={slot.id} className="card">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-white">{slot.name}</p>
                      <p className="text-xs text-slate-500">{slot.width}×{slot.height}px · ${slot.price_per_day}/day · {slot.min_days}–{slot.max_days} days</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${slot.is_active ? 'bg-green-900/30 text-green-400' : 'bg-slate-800 text-slate-500'}`}>
                      {slot.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="bg-[#0f1117] rounded-lg p-3 font-mono text-xs text-slate-400 break-all">
                    {`<script src="${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tinysponsor.com'}/api/slot/${slot.id}.js" async></script>`}
                  </div>
                  <div className="flex gap-2 mt-3">
                    <Link href={`/advertise/${slot.id}`} className="btn-secondary text-xs" target="_blank">Preview</Link>
                    <Link href={`/dashboard/sites/${siteId}/slots/${slot.id}`} className="btn-secondary text-xs">Manage</Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card text-center py-12">
              <p className="text-slate-400 mb-4">No slots yet. Create your first ad slot.</p>
              <Link href={`/dashboard/sites/${siteId}/slots/new`} className="btn-primary">Create ad slot</Link>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
