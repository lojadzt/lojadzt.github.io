-- Loja da DZT — banco de pedidos com login Google
-- Cole tudo no Supabase > SQL Editor > Run

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email text default (auth.jwt() ->> 'email'),
  products text[] not null check (array_length(products, 1) between 1 and 30),
  stage smallint not null default 0 check (stage between 0 and 5),
  quote jsonb,
  estimate date,
  tracking text check (char_length(tracking) <= 45),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pedidos_user_idx on public.pedidos (user_id, created_at desc);

-- Quem pode gerenciar a loja (e-mails do Google dos donos)
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;  -- sem policy: ninguém lê pela internet

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

alter table public.pedidos enable row level security;

create policy "ver proprios pedidos ou admin" on public.pedidos
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "cliente registra consulta" on public.pedidos
  for insert to authenticated
  with check (
    user_id = auth.uid() and stage = 0 and quote is null and tracking is null and estimate is null
    and email is not distinct from (auth.jwt() ->> 'email')
  );

create policy "so admin atualiza" on public.pedidos
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Sem policy de delete: ninguém apaga pedido pelo site.

-- Donos da loja (troque/adicione os e-mails Google de vocês)
-- Os e-mails dos donos são cadastrados direto no Supabase (não ficam no repositório público):
-- insert into public.admins (email) values ('email@gmail.com');

-- Unidades (RJ / SP Dourado): cada pedido guarda de qual unidade é
alter table public.pedidos add column if not exists unidade text not null default 'rj' check (unidade in ('rj','sp'));
