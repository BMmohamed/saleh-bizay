-- حذف الدراجات المباعة وصورها نهائيًا بعد 7 أيام من البيع. يُوقف من «معلومات المعرض» في لوحة التحكم
alter table shop_settings add column delete_sold boolean not null default true;
