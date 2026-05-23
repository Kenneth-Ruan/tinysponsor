import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import BookingForm from './BookingForm';

export async function generateMetadata({ params }: { params: Promise<{ slotId: string }> }): Promise<Metadata> {
  const { slotId } = await params;
  const supabase = await createClient();
  const { data: slot } = await supabase
    .from('ad_slots')
    .select('*, site:sites(name, domain)')
    .eq('id', slotId)
    .single();
  if (!slot) return {};
  return { title: `Advertise on ${slot.site.name}` };
}

export default async function AdvertisePage({ params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params;
  const supabase = await createClient();

  const { data: slot } = await supabase
    .from('ad_slots')
    .select('*, site:sites(name, domain)')
    .eq('id', slotId)
    .eq('is_active', true)
    .single();
  if (!slot) notFound();

  // Get booked date ranges for the calendar
  const { data: bookings } = await supabase
    .from('bookings')
    .select('start_date, end_date')
    .eq('slot_id', slotId)
    .in('status', ['pending_approval', 'approved', 'live'])
    .gte('end_date', new Date().toISOString().slice(0, 10));

  return (
    <div className="min-h-screen">
      <nav className="border-b border-[#2a2d3a] px-6 py-4">
        <span className="font-black text-xl text-white">TinySponsor</span>
      </nav>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-8">
          <p className="text-indigo-400 text-sm mb-1">Advertising on</p>
          <h1 className="text-3xl font-black text-white">{slot.site.name}</h1>
          <p className="text-slate-500 text-sm">{slot.site.domain}</p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="card text-center">
            <p className="text-xs text-slate-500 mb-1">Slot</p>
            <p className="font-semibold text-white text-sm">{slot.name}</p>
            <p className="text-xs text-slate-500">{slot.width}×{slot.height}px</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-slate-500 mb-1">Price</p>
            <p className="font-semibold text-white">${slot.price_per_day}<span className="text-slate-500 text-xs">/day</span></p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-slate-500 mb-1">Booking</p>
            <p className="font-semibold text-white text-sm">{slot.min_days}–{slot.max_days} days</p>
          </div>
        </div>

        <BookingForm slot={slot} bookedRanges={bookings ?? []} />
      </main>
    </div>
  );
}
