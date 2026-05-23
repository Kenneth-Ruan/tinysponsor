import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { getStripe } from '@/lib/stripe';
import { sendPublisherApprovalRequest, sendSponsorConfirmation } from '@/lib/email';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');
  if (!sig) return NextResponse.json({ error: 'No signature.' }, { status: 400 });

  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (e) {
    return NextResponse.json({ error: `Webhook error: ${(e as Error).message}` }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const bookingId = session.metadata?.booking_id;
    if (!bookingId) return NextResponse.json({ ok: true });

    const supabase = await createServiceClient();

    // Transition to pending_approval
    const { data: booking } = await supabase
      .from('bookings')
      .update({ status: 'pending_approval' })
      .eq('id', bookingId)
      .select('*, ad_slot:ad_slots(*, site:sites(name, domain, publisher_id, publishers(email)))')
      .single();

    if (!booking) return NextResponse.json({ ok: true });

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tinysponsor.com';
    const slot = booking.ad_slot;
    const publisherEmail = slot?.site?.publishers?.email;

    if (publisherEmail) {
      await Promise.allSettled([
        sendPublisherApprovalRequest({
          publisherEmail,
          sponsorName: booking.sponsor_name ?? booking.sponsor_email,
          slotName: slot.name,
          siteName: slot.site.name,
          startDate: booking.start_date,
          endDate: booking.end_date,
          amount: booking.total_amount,
          bookingId: booking.id,
          approveUrl: `${baseUrl}/api/bookings/${booking.id}/approve?token=${process.env.WEBHOOK_SECRET ?? 'dev'}`,
          rejectUrl: `${baseUrl}/api/bookings/${booking.id}/reject?token=${process.env.WEBHOOK_SECRET ?? 'dev'}`,
        }),
        sendSponsorConfirmation({
          sponsorEmail: booking.sponsor_email,
          sponsorName: booking.sponsor_name ?? booking.sponsor_email,
          slotName: slot.name,
          siteName: slot.site.name,
          startDate: booking.start_date,
          endDate: booking.end_date,
          amount: booking.total_amount,
        }),
      ]);
    }
  }

  return NextResponse.json({ ok: true });
}
