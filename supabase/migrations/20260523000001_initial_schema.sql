-- Publishers (site owners) — extends auth.users
create table public.publishers (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text,
  created_at timestamptz default now()
);
alter table public.publishers enable row level security;
create policy "publishers can read own row" on public.publishers for select using (auth.uid() = id);
create policy "publishers can update own row" on public.publishers for update using (auth.uid() = id);

-- Sponsors (ad buyers) — extends auth.users
create table public.sponsors (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text,
  created_at timestamptz default now()
);
alter table public.sponsors enable row level security;
create policy "sponsors can read own row" on public.sponsors for select using (auth.uid() = id);
create policy "sponsors can update own row" on public.sponsors for update using (auth.uid() = id);

-- Sites
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  publisher_id uuid not null references public.publishers on delete cascade,
  name text not null,
  domain text not null,
  created_at timestamptz default now()
);
alter table public.sites enable row level security;
create policy "publishers manage own sites" on public.sites for all using (auth.uid() = publisher_id);
create policy "sites are publicly readable" on public.sites for select using (true);

-- Ad Slots
create table public.ad_slots (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites on delete cascade,
  name text not null,
  width int not null,
  height int not null,
  price_per_day numeric(10,2) not null,
  min_days int not null default 3,
  max_days int not null default 30,
  is_active boolean not null default true,
  created_at timestamptz default now()
);
alter table public.ad_slots enable row level security;
create policy "publisher manages own slots" on public.ad_slots for all
  using (auth.uid() = (select publisher_id from public.sites where id = site_id));
create policy "slots are publicly readable" on public.ad_slots for select using (true);

-- Bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.ad_slots on delete cascade,
  sponsor_id uuid references public.sponsors on delete set null,
  sponsor_email text not null,
  sponsor_name text,
  dest_url text not null,
  image_url text not null,
  start_date date not null,
  end_date date not null,
  total_days int not null generated always as ((end_date - start_date + 1)) stored,
  total_amount numeric(10,2) not null,
  status text not null default 'pending'
    check (status in ('pending_payment', 'pending_approval', 'approved', 'rejected', 'live', 'expired')),
  stripe_session_id text,
  stripe_refund_id text,
  publisher_note text,
  created_at timestamptz default now(),
  constraint no_overlap exclude using gist (
    slot_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (status not in ('rejected', 'expired'))
);

-- Enable btree_gist for the exclusion constraint
create extension if not exists btree_gist;

alter table public.bookings enable row level security;

-- Publishers can see bookings on their slots
create policy "publisher sees bookings on own slots" on public.bookings for select
  using (
    auth.uid() = (
      select s.publisher_id from public.sites s
      join public.ad_slots sl on sl.site_id = s.id
      where sl.id = slot_id
    )
  );

-- Publishers can update status of bookings on their slots
create policy "publisher updates bookings on own slots" on public.bookings for update
  using (
    auth.uid() = (
      select s.publisher_id from public.sites s
      join public.ad_slots sl on sl.site_id = s.id
      where sl.id = slot_id
    )
  );

-- Sponsors can see own bookings
create policy "sponsor sees own bookings" on public.bookings for select
  using (auth.uid() = sponsor_id);

-- Webhook/server can insert bookings (service role only — RLS bypassed)
-- Public can read approved/live bookings (for embed snippet)
create policy "public sees live bookings" on public.bookings for select
  using (status in ('approved', 'live'));

-- Helper: get currently active booking for a slot (used by embed snippet)
create or replace function public.get_active_booking(p_slot_id uuid)
returns table (
  id uuid, dest_url text, image_url text, sponsor_name text
) language sql security definer as $$
  select id, dest_url, image_url, sponsor_name
  from public.bookings
  where slot_id = p_slot_id
    and status in ('approved', 'live')
    and start_date <= current_date
    and end_date >= current_date
  limit 1;
$$;
