-- Tabela de campanhas da Lyne Automação
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  product_id uuid null references public.products(id) on delete set null,
  platform text not null default 'Outro',
  start_date date,
  end_date date,
  status text not null default 'planned'
    check (status in ('planned', 'active', 'completed')),
  notes text,
  created_at timestamptz not null default now(),
  constraint campaigns_valid_dates check (
    start_date is null or end_date is null or end_date >= start_date
  )
);

alter table public.campaigns enable row level security;

drop policy if exists "Users can view their own campaigns" on public.campaigns;
create policy "Users can view their own campaigns"
  on public.campaigns for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own campaigns" on public.campaigns;
create policy "Users can insert their own campaigns"
  on public.campaigns for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own campaigns" on public.campaigns;
create policy "Users can update their own campaigns"
  on public.campaigns for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own campaigns" on public.campaigns;
create policy "Users can delete their own campaigns"
  on public.campaigns for delete
  using (auth.uid() = user_id);

create index if not exists campaigns_user_id_created_at_idx
  on public.campaigns (user_id, created_at desc);
