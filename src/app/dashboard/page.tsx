import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { Site } from '@/types';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: sites } = await supabase
    .from('sites')
    .select('*')
    .eq('publisher_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <div className="min-h-screen">
      <nav className="border-b border-[#2a2d3a] px-6 py-4 flex items-center justify-between">
        <span className="font-black text-xl text-white">TinySponsor</span>
        <form action="/api/auth/logout" method="POST">
          <button className="btn-secondary text-xs">Log out</button>
        </form>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-black text-white">Your Sites</h1>
          <Link href="/dashboard/sites/new" className="btn-primary">+ Add Site</Link>
        </div>

        {sites && sites.length > 0 ? (
          <div className="grid gap-4">
            {(sites as Site[]).map((site) => (
              <Link key={site.id} href={`/dashboard/sites/${site.id}`}
                className="card hover:border-indigo-600 transition flex items-center justify-between group">
                <div>
                  <p className="font-semibold text-white">{site.name}</p>
                  <p className="text-sm text-slate-500">{site.domain}</p>
                </div>
                <span className="text-indigo-400 text-sm opacity-0 group-hover:opacity-100 transition">
                  Manage →
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card text-center py-16">
            <p className="text-slate-400 mb-4">No sites yet. Add your first site to create ad slots.</p>
            <Link href="/dashboard/sites/new" className="btn-primary">Add your first site</Link>
          </div>
        )}
      </main>
    </div>
  );
}
