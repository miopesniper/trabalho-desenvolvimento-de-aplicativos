-- tabelas do eventflow

-- atualiza o updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- perfil (criado quando o usuário é cadastrado no auth)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  email       text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- categorias
create table if not exists public.categories (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(trim(name)) between 1 and 60),
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists categories_name_unique
  on public.categories (lower(trim(name)));

create or replace trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- locais
create table if not exists public.locations (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(trim(name)) between 1 and 100),
  latitude    double precision not null check (latitude  between -90  and 90),
  longitude   double precision not null check (longitude between -180 and 180),
  address     text,
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace trigger locations_set_updated_at
  before update on public.locations
  for each row execute function public.set_updated_at();

-- eventos (todo evento precisa de um local para aparecer no mapa)
create table if not exists public.events (
  id           bigint generated always as identity primary key,
  name         text not null check (char_length(trim(name)) between 1 and 120),
  description  text,
  event_date   date not null,
  event_time   time not null,
  price        numeric(10, 2) not null default 0 check (price >= 0),
  category_id  bigint not null references public.categories (id) on delete restrict,
  location_id  bigint not null references public.locations  (id) on delete restrict,
  image_url    text,   -- URL pública da foto (Storage)
  image_path   text,   -- caminho no bucket, ex: <user_id>/<arquivo>.jpg
  created_by   uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists events_event_date_idx  on public.events (event_date);
create index if not exists events_category_id_idx on public.events (category_id);
create index if not exists events_location_id_idx on public.events (location_id);
create index if not exists events_name_search_idx on public.events (lower(name));

create or replace trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- view com o evento junto com a categoria e o local
create or replace view public.events_with_details
with (security_invoker = true)
as
select
  e.id,
  e.name,
  e.description,
  e.event_date,
  e.event_time,
  e.price,
  e.image_url,
  e.image_path,
  e.created_by,
  e.created_at,
  e.updated_at,
  e.category_id,
  c.name       as category_name,
  e.location_id,
  l.name       as location_name,
  l.latitude,
  l.longitude,
  l.address
from public.events e
join public.categories c on c.id = e.category_id
join public.locations  l on l.id = e.location_id;

-- rls
alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.locations  enable row level security;
alter table public.events     enable row level security;

drop policy if exists "profiles: ver o próprio"    on public.profiles;
drop policy if exists "profiles: editar o próprio" on public.profiles;
create policy "profiles: ver o próprio"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles: editar o próprio"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "categories: ler"    on public.categories;
drop policy if exists "categories: criar"  on public.categories;
drop policy if exists "categories: editar" on public.categories;
create policy "categories: ler"
  on public.categories for select to authenticated using (true);
create policy "categories: criar"
  on public.categories for insert to authenticated with check (true);
create policy "categories: editar"
  on public.categories for update to authenticated using (true) with check (true);

drop policy if exists "locations: ler"    on public.locations;
drop policy if exists "locations: criar"  on public.locations;
drop policy if exists "locations: editar" on public.locations;
create policy "locations: ler"
  on public.locations for select to authenticated using (true);
create policy "locations: criar"
  on public.locations for insert to authenticated with check (true);
create policy "locations: editar"
  on public.locations for update to authenticated using (true) with check (true);

drop policy if exists "events: ler"             on public.events;
drop policy if exists "events: criar"           on public.events;
drop policy if exists "events: editar (autor)"  on public.events;
create policy "events: ler"
  on public.events for select to authenticated using (true);
create policy "events: criar"
  on public.events for insert to authenticated
  with check ((select auth.uid()) = created_by);
create policy "events: editar (autor)"
  on public.events for update to authenticated
  using ((select auth.uid()) = created_by)
  with check ((select auth.uid()) = created_by);

-- bucket das fotos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-images',
  'event-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do nothing;

drop policy if exists "event-images: upload na própria pasta" on storage.objects;
drop policy if exists "event-images: editar os próprios"      on storage.objects;
drop policy if exists "event-images: apagar os próprios"      on storage.objects;

create policy "event-images: upload na própria pasta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'event-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "event-images: editar os próprios"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'event-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "event-images: apagar os próprios"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'event-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
