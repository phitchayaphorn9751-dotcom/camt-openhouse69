-- CAMT Openhouse69: ตารางหลัก (รันใน Supabase SQL Editor)
create extension if not exists pgcrypto;

create table if not exists participants (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  email       text,                   -- เก็บเป็นตัวพิมพ์เล็กเสมอ
  email_key   text,                   -- อีเมลที่ normalize แล้ว (Gmail ตัดจุด/+tag) ใช้จับคู่ตอนล็อกอิน Google
  phone       text,
  school      text,
  source      text not null default 'form' check (source in ('form','walkin','admin')),
  form_ref    text unique,            -- Response ID จาก Google Form (กันนำเข้าซ้ำ)
  extra       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists participants_email_idx on participants (email);
create index if not exists participants_email_key_idx on participants (email_key);
create index if not exists participants_phone_idx on participants (phone);

-- participant_id เป็น UNIQUE: เช็คอินได้ครั้งเดียว แม้สแกนพร้อมกันหลายจุด
create table if not exists checkins (
  id              uuid primary key default gen_random_uuid(),
  participant_id  uuid not null unique references participants(id) on delete cascade,
  checked_in_at   timestamptz not null default now(),
  station         text,
  staff           text,
  method          text not null default 'qr' check (method in ('qr','manual'))
);

create table if not exists settings (
  key    text primary key,
  value  jsonb not null
);
insert into settings (key, value) values ('walkin_open', 'true'::jsonb)
  on conflict (key) do nothing;

-- ปิดการเข้าถึงตรงจาก browser: ทุกอย่างผ่านเซิร์ฟเวอร์ด้วย service role เท่านั้น
alter table participants enable row level security;
alter table checkins     enable row level security;
alter table settings     enable row level security;
