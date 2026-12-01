-- o app passou a usar a api, então tira o acesso direto ao banco

drop policy if exists "profiles: ver o próprio"    on public.profiles;
drop policy if exists "profiles: editar o próprio" on public.profiles;

drop policy if exists "categories: ler"    on public.categories;
drop policy if exists "categories: criar"  on public.categories;
drop policy if exists "categories: editar" on public.categories;

drop policy if exists "locations: ler"    on public.locations;
drop policy if exists "locations: criar"  on public.locations;
drop policy if exists "locations: editar" on public.locations;

drop policy if exists "events: ler"            on public.events;
drop policy if exists "events: criar"          on public.events;
drop policy if exists "events: editar (autor)" on public.events;

alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.locations  enable row level security;
alter table public.events     enable row level security;

drop policy if exists "event-images: upload na própria pasta" on storage.objects;
drop policy if exists "event-images: editar os próprios"      on storage.objects;
drop policy if exists "event-images: apagar os próprios"      on storage.objects;
