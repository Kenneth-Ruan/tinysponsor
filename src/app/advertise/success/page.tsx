import Link from 'next/link';

export default function SuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="text-5xl mb-6">🎉</div>
        <h1 className="text-3xl font-black text-white mb-4">Booking received!</h1>
        <p className="text-slate-400 mb-2">
          Your payment was successful. The publisher will review your ad within 48 hours.
        </p>
        <p className="text-slate-400 mb-8">
          You&apos;ll receive an email confirmation shortly, and another when your ad is approved.
        </p>
        <Link href="/" className="btn-secondary">Back to TinySponsor</Link>
      </div>
    </div>
  );
}
