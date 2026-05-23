import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { getStripe } from '@/lib/stripe';

export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const slotId = fd.get('slot_id') as string;
  const startDate = fd.get('start_date') as string;
  const endDate = fd.get('end_date') as string;
  const sponsorName = fd.get('sponsor_name') as string;
  const sponsorEmail = fd.get('sponsor_email') as string;
  const destUrl = fd.get('dest_url') as string;
  const imageFile = fd.get('image') as File | null;

  if (!slotId || !startDate || !endDate || !sponsorEmail || !destUrl || !imageFile) {
    return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
  }

  const supabase = await createServiceClient();

  // Fetch slot + site
  const { data: slot } = await supabase
    .from('ad_slots')
    .select('*, site:sites(id, name, domain, publisher_id, publishers(email))')
    .eq('id', slotId)
    .eq('is_active', true)
    .single();
  if (!slot) return NextResponse.json({ error: 'Slot not found.' }, { status: 404 });

  // Calculate total
  const days = Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1;
  if (days < slot.min_days || days > slot.max_days) {
    return NextResponse.json({ error: `Booking must be ${slot.min_days}–${slot.max_days} days.` }, { status: 400 });
  }
  const totalAmount = parseFloat((days * slot.price_per_day).toFixed(2));

  // Upload image to Supabase Storage
  const ext = imageFile.name.split('.').pop() ?? 'png';
  const imgPath = `ads/${slotId}/${Date.now()}.${ext}`;
  const bytes = await imageFile.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from('ad-images')
    .upload(imgPath, bytes, { contentType: imageFile.type });
  if (uploadError) return NextResponse.json({ error: 'Image upload failed.' }, { status: 500 });

  const { data: { publicUrl: imageUrl } } = supabase.storage.from('ad-images').getPublicUrl(imgPath);

  // Create booking in pending_payment state
  const { data: booking, error: bookingError } = await supabase
    .from('bookings')
    .insert({
      slot_id: slotId,
      sponsor_email: sponsorEmail,
      sponsor_name: sponsorName,
      dest_url: destUrl,
      image_url: imageUrl,
      start_date: startDate,
      end_date: endDate,
      total_amount: totalAmount,
      status: 'pending_payment',
    })
    .select()
    .single();
  if (bookingError) return NextResponse.json({ error: bookingError.message }, { status: 500 });

  // Create Stripe checkout session
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const session = await getStripe().checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'payment',
    customer_email: sponsorEmail,
    line_items: [{
      price_data: {
        currency: 'usd',
        unit_amount: Math.round(totalAmount * 100),
        product_data: {
          name: `Ad slot: ${slot.name} on ${slot.site.name}`,
          description: `${startDate} → ${endDate} (${days} days)`,
        },
      },
      quantity: 1,
    }],
    metadata: { booking_id: booking.id },
    success_url: `${baseUrl}/advertise/success?booking=${booking.id}`,
    cancel_url: `${baseUrl}/advertise/${slotId}`,
  });

  // Save stripe session id
  await supabase.from('bookings').update({ stripe_session_id: session.id }).eq('id', booking.id);

  return NextResponse.json({ checkout_url: session.url });
}
