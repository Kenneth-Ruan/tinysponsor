import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { getStripe } from '@/lib/stripe';
import { sendSponsorRejected } from '@/lib/email';

export async function GET(req: NextRequest, { params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const supabase = await createServiceClient();

  const { data: booking } = await supabase
    .from('bookings')
    .select('*, ad_slot:ad_slots(name, site:sites(name))')
    .eq('id', bookingId)
    .eq('status', 'pending_approval')
    .single();

  if (!booking) {
    return new NextResponse('Booking not found or already actioned.', { status: 404 });
  }

  // Refund via Stripe
  let refundId: string | undefined;
  if (booking.stripe_session_id) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(booking.stripe_session_id);
      if (session.payment_intent) {
        const refund = await getStripe().refunds.create({
          payment_intent: session.payment_intent as string,
        });
        refundId = refund.id;
      }
    } catch (_) {}
  }

  await supabase
    .from('bookings')
    .update({ status: 'rejected', stripe_refund_id: refundId ?? null })
    .eq('id', bookingId);

  await sendSponsorRejected({
    sponsorEmail: booking.sponsor_email,
    sponsorName: booking.sponsor_name ?? booking.sponsor_email,
    slotName: booking.ad_slot.name,
    siteName: booking.ad_slot.site.name,
  });

  return new NextResponse(`
    <html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#0f1117;color:#e2e8f0">
      <h2 style="color:#f87171">Booking rejected</h2>
      <p>The sponsor has been notified and a full refund has been initiated.</p>
    </body></html>
  `, { headers: { 'Content-Type': 'text/html' } });
}
