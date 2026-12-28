-- Datos FICTICIOS de demostración (is_demo). Sin dinero ni valoración: no alteran la economía.

insert into public.countries(name,currency)
values('Argentina','ARS'),('España','EUR'),('México','MXN')
on conflict (name) do nothing;

insert into public.cities(country_id,name)
select id,c
from public.countries
join (values
  ('Argentina','Buenos Aires'),
  ('Argentina','Córdoba'),
  ('España','Madrid'),
  ('México','Monterrey')
) v(p,c) on p=name
on conflict (country_id,name) do nothing;

insert into public.companies(name,city_id,sector,activity,ownership,statute,is_demo)
select v.n,c.id,v.s,v.a,v.o,v.e,true
from (values
  ('Austral Demo Foods','Córdoba','Alimentos','Producción de alimentos','privada','familiar'),
  ('Meridiano Demo Tech','Madrid','Tecnología','Software empresarial','publica','accionistas'),
  ('Puerto Demo Logística','Buenos Aires','Logística','Transporte y almacenes','privada','tradicional'),
  ('Sierra Demo Energía','Monterrey','Energía','Generación eléctrica','estatal','ejecutiva')
) v(n,city,s,a,o,e)
join public.cities c on c.name=v.city
where not exists (
  select 1 from public.companies existing
  where lower(existing.name)=lower(v.n)
);
