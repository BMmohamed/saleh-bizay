-- دخول النسخة المحلية فقط. عند الربط يحل محله Supabase Auth ولا يُنقل هذا الملف
create table admin_account (
  id             boolean primary key default true check (id),
  password_hash  text not null,
  failed         integer not null default 0,
  locked_until   timestamptz
);
create table admin_sessions (
  token_hash  text primary key,
  account     boolean not null default true references admin_account on delete cascade,
  expires_at  timestamptz not null
);
