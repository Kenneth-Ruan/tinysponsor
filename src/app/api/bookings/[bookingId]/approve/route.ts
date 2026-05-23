import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { sendSponsorApproved } from '@/lib/email';

export async function GET(req: NextRequest, { params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const supabase = await createServiceClient();

  const { data: booking } = await supabase
    .from('bookings')
    .update({ status: 'approved' })
    .eq('id', bookingId)
    .in('status', ['pending_approval'])
    .select('*, ad_slot:ad_slots(name, site:sites(name))')
    .single();

  if (!booking) {
    return new NextResponse('Booking not found or already actioned.', { status: 404 });
  }

  await sendSponsorApproved({
    sponsorEmail: booking.sponsor_email,
    sponsorName: booking.sponsor_name ?? booking.sponsor_email,
    slotName: booking.ad_slot.name,
    siteName: booking.ad_slot.site.name,
    startDate: booking.start_date,
  });

  return new NextResponse(`
    <html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#0f1117;color:#e2e8f0">
      <h2 style="color:#4ade80">Ad approved!</h2>
      <p>The sponsor has been notified. The ad goes live on ${booking.start_date}.</p>
    </body></html>
  `, { headers: { 'Content-Type': 'text/html' } });
}
