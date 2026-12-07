-- SWIFT PLUG database setup.
-- WARNING: These policies intentionally allow anonymous admin operations
-- because the requested admin site has no login. This is NOT secure for production.

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  category text not null default 'Other',
  price numeric(12,2) not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_location text default '',
  customer_phone text default '',
  items jsonb not null default '[]'::jsonb,
  total numeric(12,2) not null default 0,
  status text not null default 'New',
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.orders enable row level security;

drop policy if exists "Public can view products" on public.products;
create policy "Public can view products" on public.products for select to anon, authenticated using (true);
drop policy if exists "Public can add products" on public.products;
create policy "Public can add products" on public.products for insert to anon, authenticated with check (true);
drop policy if exists "Public can edit products" on public.products;
create policy "Public can edit products" on public.products for update to anon, authenticated using (true) with check (true);
drop policy if exists "Public can delete products" on public.products;
create policy "Public can delete products" on public.products for delete to anon, authenticated using (true);

drop policy if exists "Public can create orders" on public.orders;
create policy "Public can create orders" on public.orders for insert to anon, authenticated with check (true);
drop policy if exists "Public can view orders" on public.orders;
create policy "Public can view orders" on public.orders for select to anon, authenticated using (true);
drop policy if exists "Public can update orders" on public.orders;
create policy "Public can update orders" on public.orders for update to anon, authenticated using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
drop policy if exists "Public can upload product images" on storage.objects;
create policy "Public can upload product images" on storage.objects for insert to anon, authenticated with check (bucket_id = 'product-images');
drop policy if exists "Public can update product images" on storage.objects;
create policy "Public can update product images" on storage.objects for update to anon, authenticated using (bucket_id = 'product-images') with check (bucket_id = 'product-images');
drop policy if exists "Public can delete product images" on storage.objects;
create policy "Public can delete product images" on storage.objects for delete to anon, authenticated using (bucket_id = 'product-images');
