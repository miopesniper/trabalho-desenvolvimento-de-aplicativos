-- dados de exemplo

insert into public.categories (name)
select v.name
from (values
  ('Música'),
  ('Tecnologia'),
  ('Esporte'),
  ('Gastronomia'),
  ('Arte e Cultura')
) as v(name)
where not exists (
  select 1 from public.categories c where lower(trim(c.name)) = lower(trim(v.name))
);

insert into public.locations (name, latitude, longitude, address)
select v.name, v.lat, v.lng, v.address
from (values
  ('Parque Ibirapuera',     -23.587416, -46.657634, 'Av. Pedro Álvares Cabral, s/n - Vila Mariana, São Paulo - SP'),
  ('Allianz Parque',        -23.527474, -46.678399, 'Av. Francisco Matarazzo, 1705 - Água Branca, São Paulo - SP'),
  ('Expo Center Norte',     -23.511980, -46.616430, 'R. José Bernardo Pinto, 333 - Vila Guilherme, São Paulo - SP'),
  ('MASP',                  -23.561414, -46.655881, 'Av. Paulista, 1578 - Bela Vista, São Paulo - SP'),
  ('Mercado Municipal',     -23.541646, -46.629556, 'R. da Cantareira, 306 - Centro Histórico, São Paulo - SP')
) as v(name, lat, lng, address)
where not exists (
  select 1 from public.locations l where l.name = v.name
);

insert into public.events (name, description, event_date, event_time, price, category_id, location_id, created_by)
select v.name, v.description, v.event_date::date, v.event_time::time, v.price,
       c.id, l.id, null
from (values
  ('Festival de Jazz no Parque',
   'Shows de jazz ao ar livre com bandas locais. Leve sua canga!',
   '2026-12-13', '16:00', 0.00,  'Música',         'Parque Ibirapuera'),
  ('Tech Summit SP',
   'Palestras sobre desenvolvimento mobile, IA e cloud.',
   '2026-12-18', '09:00', 149.90, 'Tecnologia',    'Expo Center Norte'),
  ('Show de Verão',
   'Grande show de abertura do verão.',
   '2027-01-10', '20:00', 220.00, 'Música',         'Allianz Parque'),
  ('Exposição Arte Brasileira',
   'Mostra com obras de artistas brasileiros do século XX.',
   '2026-12-05', '10:00', 70.00,  'Arte e Cultura', 'MASP'),
  ('Tour Gastronômico do Mercadão',
   'Degustação guiada pelos boxes mais famosos do mercado.',
   '2026-12-20', '11:00', 89.00,  'Gastronomia',    'Mercado Municipal'),
  ('Corrida Noturna 5K',
   'Corrida de 5 km pelo parque com kit e medalha.',
   '2027-01-17', '19:30', 60.00,  'Esporte',        'Parque Ibirapuera')
) as v(name, description, event_date, event_time, price, category, location)
join public.categories c on lower(c.name) = lower(v.category)
join public.locations  l on l.name = v.location
where not exists (
  select 1 from public.events e where e.name = v.name
);
