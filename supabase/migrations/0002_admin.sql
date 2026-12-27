-- المسودة تقبل النقص، والمنشورة لا بد أن تكتمل معلوماتها الأساسية
alter table bikes
  drop constraint bikes_brand_check,
  alter column engine_cc drop not null,
  alter column mileage_km drop not null,
  alter column mileage_km drop default,
  add column show_year boolean not null default true,
  add column price_hidden boolean not null default false,
  add column warranty text,
  add column video_url text,
  add column extras jsonb not null default '{}',
  drop column search_text;

alter table bikes
  add column search_text text generated always as (
    normalize_ar(name || ' ' || brand || ' ' || model || ' ' || type || ' ' || coalesce(engine_cc::text, '') || ' '
      || case when show_year then coalesce(year::text, '') else '' end)
  ) stored,
  add constraint bikes_published_complete check (
    not published or (brand <> '' and model <> '' and type <> '' and engine_cc is not null and mileage_km is not null and cardinality(images) > 0)
  );

comment on column bikes.extras is 'الخانات الاختيارية: {"accidents": {"on": true, "text": "..."}}. المطفأة تبقى محفوظة ولا تصل للزبون';

-- ما يراه الزبون فقط: بدون السعر المخفي والسنة المخفية والخانات المطفأة والمسودات
-- security_invoker حتى لا تتجاوز صلاحيات الجدول في Supabase
create view public_bikes with (security_invoker = true) as
select
  id, name, brand, model, type, condition, availability, featured, engine_cc, mileage_km,
  gears, cooling, brakes, warranty, video_url, colors, about, images, sold_at, created_at, search_text,
  case when show_year then year end as year,
  case when price_hidden then null else price end as price,
  coalesce((
    select jsonb_object_agg(key, value->>'text') from jsonb_each(extras)
    where value->>'on' = 'true' and btrim(coalesce(value->>'text', '')) <> ''
  ), '{}'::jsonb) as extras
from bikes
where published;

create table shop_settings (
  id          boolean primary key default true check (id),
  whatsapp    text not null default '',
  phone       text not null default '',
  address     text not null default '',
  hours       text not null default '',
  map_url     text not null default '',
  instagram   text not null default '',
  snapchat    text not null default '',
  tiktok      text not null default '',
  x           text not null default '',
  faqs        jsonb not null default '[]',
  updated_at  timestamptz not null default now()
);
alter table shop_settings enable row level security;

insert into shop_settings (faqs) values ('[
  {"q": "وين موقع المعرض؟", "a": ""},
  {"q": "ما هي أوقات العمل؟", "a": ""},
  {"q": "هل يوجد تقسيط؟", "a": ""},
  {"q": "هل يوجد ضمان؟", "a": ""},
  {"q": "كيف يتم نقل الملكية؟", "a": ""},
  {"q": "هل تقبلون الاستبدال؟", "a": ""}
]');
