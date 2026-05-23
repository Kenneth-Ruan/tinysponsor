'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function NewSitePage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push('/auth/login'); return; }
    const { data, error } = await supabase
      .from('sites')
      .insert({ name, domain, publisher_id: user.id })
      .select()
      .single();
    if (error) { setError(error.message); setLoading(false); return; }
    router.push(`/dashboard/sites/${data.id}`);
  }

  return (
    <div className="min-h-screen">
      <nav className="border-b border-[#2a2d3a] px-6 py-4 flex items-center gap-3">
        <Link href="/dashboard" className="text-slate-400 hover:text-white text-sm font-semibold">Dashboard</Link>
        <span className="text-[#2a2d3a]">/</span>
        <span className="text-white text-sm font-semibold">New Site</span>
      </nav>
      <main className="max-w-lg mx-auto px-6 py-10">
        <h1 className="text-2xl font-black text-white mb-8">Add a site</h1>
        <div className="card">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">Site name</label>
              <input value={name} onChange={(e) => setName(e.target.value)}
                required className="input" placeholder="My Awesome Blog" />
            </div>
            <div>
              <label className="label">Domain</label>
              <input value={domain} onChange={(e) => setDomain(e.target.value)}
                required className="input" placeholder="mysite.com" />
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Creating…' : 'Create site'}
              </button>
              <Link href="/dashboard" className="btn-secondary">Cancel</Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
