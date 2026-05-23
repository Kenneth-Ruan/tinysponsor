import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

// Returns a JS snippet that injects the current ad (or an "Advertise here" CTA)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params;
  const supabase = await createServiceClient();

  const { data: booking } = await supabase.rpc('get_active_booking', { p_slot_id: slotId });
  const ad = booking?.[0];

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tinysponsor.com';

  let js: string;
  if (ad) {
    js = `(function(){
  var el=document.currentScript.parentNode;
  var a=document.createElement('a');
  a.href=${JSON.stringify(ad.dest_url)};
  a.target='_blank';a.rel='noopener noreferrer';
  var img=document.createElement('img');
  img.src=${JSON.stringify(ad.image_url)};
  img.alt=${JSON.stringify(ad.sponsor_name ?? 'Sponsor')};
  img.style.cssText='display:block;max-width:100%;height:auto;border-radius:4px';
  a.appendChild(img);el.appendChild(a);
})();`;
  } else {
    js = `(function(){
  var el=document.currentScript.parentNode;
  var a=document.createElement('a');
  a.href=${JSON.stringify(`${baseUrl}/advertise/${slotId}`)};
  a.target='_blank';a.rel='noopener noreferrer';
  a.style.cssText='display:flex;align-items:center;justify-content:center;border:2px dashed #4f46e5;border-radius:6px;padding:12px;text-decoration:none;color:#6366f1;font-family:sans-serif;font-size:13px;opacity:0.7';
  a.textContent='Advertise here';
  el.appendChild(a);
})();`;
  }

  return new NextResponse(js, {
    headers: {
      'Content-Type': 'application/javascript',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=60',
    },
  });
}
