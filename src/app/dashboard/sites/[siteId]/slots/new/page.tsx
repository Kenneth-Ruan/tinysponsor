'use client';
import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function NewSlotPage() {
  const router = useRouter();
  const { siteId } = useParams<{ siteId: string }>();
  const [form, setForm] = useState({ name: '', width: '300', height: '250', price_per_day: '5', min_days: '3', max_days: '30' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.from('ad_slots').insert({
      site_id: siteId,
      name: form.name,
      width: parseInt(form.width),
      height: parseInt(form.height),
      price_per_day: parseFloat(form.price_per_day),
      min_days: parseInt(form.min_days),
      max_days: parseInt(form.max_days),
    });
    if (error) { setError(error.message); setLoading(false); return; }
    router.push(`/dashboard/sites/${siteId}`);
  }

  const presets = [
    { label: 'Banner (728×90)', w: '728', h: '90' },
    { label: 'Medium Rectangle (300×250)', w: '300', h: '250' },
    { label: 'Large Rectangle (336×280)', w: '336', h: '280' },
    { label: 'Half Page (300×600)', w: '300', h: '600' },
    { label: 'Leaderboard (970×90)', w: '970', h: '90' },
  ];

  return (
    <div className="min-h-screen">
      <nav className="border-b border-[#2a2d3a] px-6 py-4 flex items-center gap-3">
        <Link href="/dashboard" className="text-slate-400 hover:text-white text-sm">Dashboard</Link>
        <span className="text-[#2a2d3a]">/</span>
        <Link href={`/dashboard/sites/${siteId}`} className="text-slate-400 hover:text-white text-sm">Site</Link>
        <span className="text-[#2a2d3a]">/</span>
        <span className="text-white text-sm font-semibold">New Slot</span>
      </nav>

      <main className="max-w-lg mx-auto px-6 py-10">
        <h1 className="text-2xl font-black text-white mb-8">Create ad slot</h1>
        <div className="card">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">Slot name</label>
              <input value={form.name} onChange={set('name')} required className="input" placeholder="Sidebar Top" />
            </div>

            <div>
              <label className="label mb-2">Size preset</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {presets.map((p) => (
                  <button key={p.label} type="button"
                    onClick={() => setForm((f) => ({ ...f, width: p.w, height: p.h }))}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition ${form.width === p.w && form.height === p.h ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-[#2a2d3a] text-slate-400 hover:border-indigo-600'}`}>
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="label">Width (px)</label>
                  <input type="number" value={form.width} onChange={set('width')} required className="input" />
                </div>
                <div className="flex-1">
                  <label className="label">Height (px)</label>
                  <input type="number" value={form.height} onChange={set('height')} required className="input" />
                </div>
              </div>
            </div>

            <div>
              <label className="label">Price per day (USD)</label>
              <input type="number" step="0.01" min="0.50" value={form.price_per_day} onChange={set('price_per_day')} required className="input" />
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="label">Min booking (days)</label>
                <input type="number" min="1" value={form.min_days} onChange={set('min_days')} required className="input" />
              </div>
              <div className="flex-1">
                <label className="label">Max booking (days)</label>
                <input type="number" min="1" value={form.max_days} onChange={set('max_days')} required className="input" />
              </div>
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Creating…' : 'Create slot'}
              </button>
              <Link href={`/dashboard/sites/${siteId}`} className="btn-secondary">Cancel</Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
