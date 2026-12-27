-- لـ Supabase فقط: الدخول، مخزن الصور، وإغلاق الواجهة العامة. النسخة المحلية تستخدم local/auth.sql

-- الموقع يقرأ القاعدة من الخادم فقط، فلا يحتاج زوار الواجهة العامة أي صلاحية
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on function normalize_ar(text) from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter function normalize_ar(text) set search_path = '';

create table admin_sessions (
  token_hash     text primary key,
  user_id        uuid not null references auth.users on delete cascade,
  password_mark  text not null,
  expires_at     timestamptz not null
);
create index admin_sessions_user_idx on admin_sessions (user_id);
alter table admin_sessions enable row level security;

create table login_attempts (
  id          bigint generated always as identity primary key,
  ip_hash     text not null,
  created_at  timestamptz not null default now()
);
create index login_attempts_ip_idx on login_attempts (ip_hash, created_at);
alter table login_attempts enable row level security;

-- مخزن خاص بدون سياسات: لا يفتحه ولا يرفع إليه إلا خادم الموقع
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 4194304, '{image/webp}');
