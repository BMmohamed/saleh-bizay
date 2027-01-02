-- الممشى غير المعروف يبقى فارغًا ولا يظهر للزبون، بدل كتابة 0 غير صحيح
alter table bikes
  drop constraint bikes_published_complete,
  add constraint bikes_published_complete check (
    not published or (brand <> '' and model <> '' and type <> '' and engine_cc is not null and cardinality(images) > 0)
  );
