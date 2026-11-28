-- Lyne Automação: schema inicial multiusuário.
-- Execute no SQL Editor do projeto Supabase. RLS isola os registros por usuário.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  image_url text,
  affiliate_url text,
  platform text not null default 'shopee' check (platform in ('shopee','infoproduto','outro')),
  category text,
  price numeric(12,2),
  commission_estimate numeric(12,2),
  description text,
  status text not null default 'draft' check (status in ('active','draft','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null,
  channel text,
  scheduled_at timestamptz,
  status text not null default 'draft' check (status in ('draft','scheduled','published','cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  campaign_id uuid references public.campaigns(id) on delete set null,
  content_type text not null default 'caption',
  prompt text,
  body text not null,
  status text not null default 'draft' check (status in ('draft','approved','published')),
  created_at timestamptz not null default now()
);

create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  schedule text,
  is_enabled boolean not null default false,
  approval_required boolean not null default true,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  campaign_id uuid references public.campaigns(id) on delete set null,
  source text not null default 'manual',
  recorded_at timestamptz not null default now(),
  clicks integer not null default 0 check (clicks >= 0),
  sales integer not null default 0 check (sales >= 0),
  revenue numeric(12,2) not null default 0 check (revenue >= 0),
  commission numeric(12,2) not null default 0 check (commission >= 0)
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists products_user_created_idx on public.products(user_id, created_at desc);
create index if not exists campaigns_user_schedule_idx on public.campaigns(user_id, scheduled_at);
create index if not exists contents_user_created_idx on public.contents(user_id, created_at desc);
create index if not exists metrics_user_recorded_idx on public.metrics(user_id, recorded_at desc);
create index if not exists activity_logs_user_created_idx on public.activity_logs(user_id, created_at desc);

-- Todas as tabelas com dados de negócio usam RLS e escopo auth.uid().
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.campaigns enable row level security;
alter table public.contents enable row level security;
alter table public.automations enable row level security;
alter table public.metrics enable row level security;
alter table public.activity_logs enable row level security;

drop policy if exists "profile owner access" on public.profiles;
create policy "profile owner access" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "products owner access" on public.products;
create policy "products owner access" on public.products
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "campaigns owner access" on public.campaigns;
create policy "campaigns owner access" on public.campaigns
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "contents owner access" on public.contents;
create policy "contents owner access" on public.contents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "automations owner access" on public.automations;
create policy "automations owner access" on public.automations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "metrics owner access" on public.metrics;
create policy "metrics owner access" on public.metrics
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "activity logs owner access" on public.activity_logs;
create policy "activity logs owner access" on public.activity_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Cria perfil automaticamente quando uma conta é criada.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.email));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Mantém updated_at atualizado nas tabelas editáveis.
create or replace function public.set_updated_at()
returns trigger language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
for each row execute procedure public.set_updated_at();

drop trigger if exists campaigns_updated_at on public.campaigns;
create trigger campaigns_updated_at before update on public.campaigns
for each row execute procedure public.set_updated_at();

drop trigger if exists automations_updated_at on public.automations;
create trigger automations_updated_at before update on public.automations
for each row execute procedure public.set_updated_at();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();
