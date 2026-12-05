-- MIDA — initial schema (Supabase / PostgreSQL)
-- Catalogue tables are public-read and admin-write. User data is owner-only (Row Level Security).

-- ───────────── Profiles & roles ─────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  display_name text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
-- users may update their display name but never their role
create policy "update own profile" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));
create policy "admins manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ───────────── Catalogue ─────────────
create table if not exists public.stores (
  id text primary key check (id ~ '^[a-z0-9-]{2,32}$'),
  name text not null,
  short text not null,
  color text not null default '#2f7350',
  website text,
  active boolean not null default true
);

create table if not exists public.products (
  id text primary key,
  barcode text unique check (barcode is null or barcode ~ '^[0-9]{8,14}$'),
  name_fr text not null,
  name_ar text,
  brand text,
  category text not null check (category in ('fresh','meat','dairy','grocery','bakery','spices','sweet','other')),
  image_url text,
  size numeric not null check (size > 0),
  unit text not null check (unit in ('g','ml','pc')),
  ingredient_key text,
  bulk boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists products_ingredient_idx on public.products (ingredient_key);

create table if not exists public.prices (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  store_id text not null references public.stores(id) on delete cascade,
  price numeric(10,3) not null check (price > 0),
  available boolean,
  status text not null check (status in ('verified','receipt','estimate')),
  source text not null check (length(source) > 0),
  checked_at date,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  constraint verified_needs_date check (status <> 'verified' or checked_at is not null)
);
create unique index if not exists prices_product_store_status on public.prices (product_id, store_id, status);

create table if not exists public.price_history (
  id bigserial primary key,
  product_id text not null,
  store_id text not null,
  price numeric(10,3) not null,
  status text not null,
  source text not null,
  checked_at date,
  recorded_at timestamptz not null default now()
);

create or replace function public.log_price() returns trigger language plpgsql as $$
begin
  insert into public.price_history (product_id, store_id, price, status, source, checked_at)
  values (new.product_id, new.store_id, new.price, new.status, new.source, new.checked_at);
  return new;
end $$;
drop trigger if exists prices_history on public.prices;
create trigger prices_history after insert or update of price, status on public.prices for each row execute function public.log_price();

create table if not exists public.promotions (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  store_id text not null references public.stores(id) on delete cascade,
  original_price numeric(10,3) not null check (original_price > 0),
  promo_price numeric(10,3) not null check (promo_price > 0),
  starts_at date,
  ends_at date not null,
  source text not null check (length(source) > 0),
  verified_at date not null,
  constraint promo_lower check (promo_price < original_price)
);

alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.prices enable row level security;
alter table public.price_history enable row level security;
alter table public.promotions enable row level security;

create policy "public read stores" on public.stores for select using (true);
create policy "public read products" on public.products for select using (true);
create policy "public read prices" on public.prices for select using (true);
create policy "public read promotions" on public.promotions for select using (true);
create policy "admin read history" on public.price_history for select using (public.is_admin());
create policy "admin write stores" on public.stores for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write prices" on public.prices for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write promotions" on public.promotions for all using (public.is_admin()) with check (public.is_admin());

-- ───────────── User data ─────────────
create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;
create policy "own state" on public.user_state for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Receipts submitted for price verification. Duplicate receipts rejected by unique hash.
create table if not exists public.receipts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  hash text not null unique,
  store_id text,
  purchase_date date,
  total numeric(10,3) not null check (total > 0 and total < 10000),
  lines jsonb not null default '[]',
  flags text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.receipts enable row level security;
create policy "insert own receipts" on public.receipts for insert with check (user_id = auth.uid() and status = 'pending');
create policy "read own receipts" on public.receipts for select using (user_id = auth.uid() or public.is_admin());
create policy "admin moderate receipts" on public.receipts for update using (public.is_admin()) with check (public.is_admin());

-- Anti-abuse: max 20 receipts per user per day
create or replace function public.receipts_rate_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.receipts where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'rate limit: too many receipts today';
  end if;
  return new;
end $$;
drop trigger if exists receipts_rl on public.receipts;
create trigger receipts_rl before insert on public.receipts for each row execute function public.receipts_rate_limit();

create table if not exists public.submissions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  barcode text,
  name text not null,
  brand text,
  store_id text not null references public.stores(id),
  price numeric(10,3) not null check (price > 0 and price < 10000),
  size numeric,
  unit text,
  ingredient_key text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.submissions enable row level security;
create policy "insert own submissions" on public.submissions for insert with check (user_id = auth.uid() and status = 'pending');
create policy "read own submissions" on public.submissions for select using (user_id = auth.uid() or public.is_admin());
create policy "admin moderate submissions" on public.submissions for update using (public.is_admin()) with check (public.is_admin());

-- Receipt / product images bucket (private; admins read all, users their own folder)
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false) on conflict do nothing;
create policy "upload own receipt images" on storage.objects for insert with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read own receipt images" on storage.objects for select using (bucket_id = 'receipts' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- Seed supermarkets (no prices are seeded: they must come from verified sources)
insert into public.stores (id, name, short, color, website) values
  ('carrefour', 'Carrefour', 'CARREFOUR', '#1E4FA0', 'https://www.carrefour.tn'),
  ('aziza', 'Aziza', 'AZIZA', '#E2231A', 'https://www.aziza.tn'),
  ('mg', 'MG', 'MG', '#F28C00', 'https://www.mg.tn')
on conflict (id) do nothing;
