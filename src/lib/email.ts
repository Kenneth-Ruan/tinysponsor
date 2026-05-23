import { Resend } from 'resend';

let _resend: Resend | null = null;
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY!);
  return _resend;
}

const FROM = 'TinySponsor <noreply@tinysponsor.com>';

export async function sendPublisherApprovalRequest({
  publisherEmail, sponsorName, slotName, siteName, startDate, endDate, amount, bookingId, approveUrl, rejectUrl,
}: {
  publisherEmail: string; sponsorName: string; slotName: string; siteName: string;
  startDate: string; endDate: string; amount: number; bookingId: string;
  approveUrl: string; rejectUrl: string;
}) {
  await getResend().emails.send({
    from: FROM,
    to: publisherEmail,
    subject: `New ad booking for ${slotName} on ${siteName}`,
    html: `
      <h2>New Ad Booking Request</h2>
      <p><strong>Sponsor:</strong> ${sponsorName}</p>
      <p><strong>Slot:</strong> ${slotName} on ${siteName}</p>
      <p><strong>Period:</strong> ${startDate} → ${endDate}</p>
      <p><strong>Amount paid:</strong> $${amount.toFixed(2)}</p>
      <p>
        <a href="${approveUrl}" style="background:#16a34a;color:white;padding:10px 20px;border-radius:6px;text-decoration:none;margin-right:12px">Approve</a>
        <a href="${rejectUrl}" style="background:#dc2626;color:white;padding:10px 20px;border-radius:6px;text-decoration:none">Reject</a>
      </p>
      <p style="color:#6b7280;font-size:12px">Booking ID: ${bookingId}. Auto-approves in 48 hours if no action taken.</p>
    `,
  });
}

export async function sendSponsorConfirmation({
  sponsorEmail, sponsorName, slotName, siteName, startDate, endDate, amount,
}: {
  sponsorEmail: string; sponsorName: string; slotName: string; siteName: string;
  startDate: string; endDate: string; amount: number;
}) {
  await getResend().emails.send({
    from: FROM,
    to: sponsorEmail,
    subject: `Your ad booking on ${siteName} is under review`,
    html: `
      <h2>Booking received!</h2>
      <p>Hi ${sponsorName},</p>
      <p>Your ad for <strong>${slotName}</strong> on <strong>${siteName}</strong> has been received and is pending publisher approval.</p>
      <p><strong>Period:</strong> ${startDate} → ${endDate}</p>
      <p><strong>Amount:</strong> $${amount.toFixed(2)}</p>
      <p>You'll hear back within 48 hours. If approved, your ad goes live on ${startDate}.</p>
    `,
  });
}

export async function sendSponsorApproved({
  sponsorEmail, sponsorName, slotName, siteName, startDate,
}: {
  sponsorEmail: string; sponsorName: string; slotName: string; siteName: string; startDate: string;
}) {
  await getResend().emails.send({
    from: FROM,
    to: sponsorEmail,
    subject: `Your ad on ${siteName} is approved!`,
    html: `
      <h2>Your ad is approved!</h2>
      <p>Hi ${sponsorName}, your ad for <strong>${slotName}</strong> on <strong>${siteName}</strong> has been approved and goes live on ${startDate}.</p>
    `,
  });
}

export async function sendSponsorRejected({
  sponsorEmail, sponsorName, slotName, siteName, note,
}: {
  sponsorEmail: string; sponsorName: string; slotName: string; siteName: string; note?: string;
}) {
  await getResend().emails.send({
    from: FROM,
    to: sponsorEmail,
    subject: `Ad booking update for ${siteName}`,
    html: `
      <h2>Booking not approved</h2>
      <p>Hi ${sponsorName}, unfortunately your ad for <strong>${slotName}</strong> on <strong>${siteName}</strong> was not approved.</p>
      ${note ? `<p><strong>Reason:</strong> ${note}</p>` : ''}
      <p>A full refund has been initiated and should appear in 5-10 business days.</p>
    `,
  });
}
