'use client';
import { useState, useMemo, useRef } from 'react';

interface Props {
  slot: {
    id: string;
    name: string;
    width: number;
    height: number;
    price_per_day: number;
    min_days: number;
    max_days: number;
    site: { name: string; domain: string };
  };
  bookedRanges: { start_date: string; end_date: string }[];
}

function isBooked(date: string, ranges: { start_date: string; end_date: string }[]) {
  return ranges.some((r) => date >= r.start_date && date <= r.end_date);
}

function addDays(date: string, n: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function today() { return new Date().toISOString().slice(0, 10); }

export default function BookingForm({ slot, bookedRanges }: Props) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [destUrl, setDestUrl] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const totalDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    return Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1;
  }, [startDate, endDate]);

  const totalCost = (totalDays * slot.price_per_day).toFixed(2);

  const validDates = totalDays >= slot.min_days && totalDays <= slot.max_days;

  function onImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setImage(f);
    setImagePreview(URL.createObjectURL(f));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!image) { setError('Please upload an ad image.'); return; }
    if (!validDates) { setError(`Booking must be ${slot.min_days}–${slot.max_days} days.`); return; }
    if (isBooked(startDate, bookedRanges) || isBooked(endDate, bookedRanges)) {
      setError('Selected dates overlap with an existing booking. Please choose different dates.');
      return;
    }
    setLoading(true);
    setError('');

    const fd = new FormData();
    fd.append('slot_id', slot.id);
    fd.append('start_date', startDate);
    fd.append('end_date', endDate);
    fd.append('sponsor_name', name);
    fd.append('sponsor_email', email);
    fd.append('dest_url', destUrl);
    fd.append('image', image);

    const res = await fetch('/api/bookings/create', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) { setError(json.error ?? 'Something went wrong.'); setLoading(false); return; }
    window.location.href = json.checkout_url;
  }

  return (
    <form onSubmit={submit} className="card space-y-5">
      <h2 className="text-lg font-bold text-white">Book this slot</h2>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Start date</label>
          <input type="date" value={startDate} min={addDays(today(), 1)}
            onChange={(e) => { setStartDate(e.target.value); if (endDate && e.target.value > endDate) setEndDate(''); }}
            required className="input" />
        </div>
        <div>
          <label className="label">End date</label>
          <input type="date" value={endDate}
            min={startDate ? addDays(startDate, slot.min_days - 1) : addDays(today(), slot.min_days)}
            max={startDate ? addDays(startDate, slot.max_days - 1) : undefined}
            onChange={(e) => setEndDate(e.target.value)}
            required className="input" />
        </div>
      </div>

      {totalDays > 0 && (
        <div className={`rounded-lg px-4 py-3 text-sm ${validDates ? 'bg-indigo-600/10 border border-indigo-600/20 text-indigo-300' : 'bg-red-900/20 border border-red-800 text-red-400'}`}>
          {totalDays} days · ${totalCost} total
          {!validDates && ` (must be ${slot.min_days}–${slot.max_days} days)`}
        </div>
      )}

      <div>
        <label className="label">Your name / company</label>
        <input value={name} onChange={(e) => setName(e.target.value)} required className="input" placeholder="Acme Inc." />
      </div>
      <div>
        <label className="label">Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input" placeholder="you@company.com" />
      </div>
      <div>
        <label className="label">Destination URL</label>
        <input type="url" value={destUrl} onChange={(e) => setDestUrl(e.target.value)} required className="input" placeholder="https://yoursite.com" />
      </div>

      <div>
        <label className="label">Ad image ({slot.width}×{slot.height}px recommended)</label>
        <div
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-[#2a2d3a] rounded-xl p-6 text-center cursor-pointer hover:border-indigo-500 transition">
          <input ref={inputRef} type="file" accept="image/*" onChange={onImageChange} className="hidden" />
          {imagePreview
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={imagePreview} alt="preview" className="max-h-32 mx-auto rounded object-contain" />
            : <p className="text-slate-500 text-sm">Drop image here or click to browse</p>}
        </div>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <button type="submit" disabled={loading || !validDates}
        className="btn-primary w-full justify-center text-base py-3">
        {loading ? 'Redirecting to payment…' : `Pay $${totalCost} & submit`}
      </button>
      <p className="text-xs text-slate-600 text-center">
        Your ad will go live after publisher approval. You&apos;ll receive a confirmation email.
      </p>
    </form>
  );
}
