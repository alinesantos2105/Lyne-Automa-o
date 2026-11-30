-- Private storage for Instagram OAuth credentials and one-time OAuth state.
create table if not exists public.instagram_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  instagram_user_id text not null,
  access_token text not null,
  token_expires_at timestamptz,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.instagram_connections enable row level security;
revoke all on table public.instagram_connections from anon, authenticated;
grant all on table public.instagram_connections to service_role;

create table if not exists public.instagram_oauth_states (
  state text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.instagram_oauth_states enable row level security;
revoke all on table public.instagram_oauth_states from anon, authenticated;
grant all on table public.instagram_oauth_states to service_role;
