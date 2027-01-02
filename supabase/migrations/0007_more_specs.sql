-- نوع العداد ونظام الأمان ونوع العجلات. الفارغ لا يظهر للزبون
alter table bikes add column meter text, add column security text, add column wheels text;

-- نفس العرض السابق، والأعمدة الجديدة في آخره
create or replace view public_bikes with (security_invoker = true) as
select
  id, name, brand, model, type, condition, availability, featured, engine_cc, mileage_km,
  gears, cooling, brakes, warranty, video_url, colors, about, images, sold_at, created_at, search_text,
  case when show_year then year end as year,
  case when price_hidden then null else price end as price,
  coalesce((
    select jsonb_object_agg(key, value->>'text') from jsonb_each(extras)
    where value->>'on' = 'true' and btrim(coalesce(value->>'text', '')) <> ''
  ), '{}'::jsonb) as extras,
  meter, security, wheels
from bikes
where published;
