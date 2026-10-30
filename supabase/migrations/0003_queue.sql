-- CAMT Nextopia: ระบบคิว Portfolio Clinic (รันใน Supabase SQL Editor หลัง 0001/0002)

-- โต๊ะปรึกษา 12 โต๊ะ (SE 2, ANI 4, MMIT 2, DG 2, DII 2) และจุดเรียกคิว A/B
create table if not exists queue_desks (
  key      text primary key,                 -- เช่น 'SE-1'
  branch   text not null check (branch in ('SE','ANI','MMIT','DG','DII')),
  num      int  not null,
  point    text not null default 'A' check (point in ('A','B')),
  enabled  boolean not null default true,
  unique (branch, num)
);

insert into queue_desks (key, branch, num, point) values
  ('SE-1','SE',1,'A'), ('SE-2','SE',2,'A'),
  ('ANI-1','ANI',1,'A'), ('ANI-2','ANI',2,'A'), ('ANI-3','ANI',3,'A'), ('ANI-4','ANI',4,'A'),
  ('MMIT-1','MMIT',1,'B'), ('MMIT-2','MMIT',2,'B'),
  ('DG-1','DG',1,'B'), ('DG-2','DG',2,'B'),
  ('DII-1','DII',1,'B'), ('DII-2','DII',2,'B')
on conflict (key) do nothing;

create table if not exists queue_tickets (
  id              uuid primary key default gen_random_uuid(),
  participant_id  uuid not null references participants(id) on delete cascade,
  event_date      date not null,                       -- วันงาน (เวลาไทย) เลขคิวเริ่มใหม่ทุกวัน
  branch          text not null check (branch in ('SE','ANI','MMIT','DG','DII')),
  num             int  not null,
  status          text not null default 'waiting'
                  check (status in ('waiting','requested','called','serving','done','skipped','cancelled')),
  desk_key        text references queue_desks(key),
  point           text,
  queued_at       timestamptz not null default now(),  -- ลำดับในคิว (คืนเข้าคิว = ไปท้ายแถว)
  created_at      timestamptz not null default now(),
  requested_at    timestamptz,
  called_at       timestamptz,
  started_at      timestamptz,
  finished_at     timestamptz,
  repeat_count    int not null default 0,
  constraint queue_tickets_number_key unique (event_date, branch, num)
);

-- คนหนึ่งมีคิวที่ยังใช้งานอยู่ได้ครั้งละ 1 คิว (กันกดรับซ้ำ/รับพร้อมกัน)
create unique index if not exists queue_one_active_per_person
  on queue_tickets (participant_id) where status in ('waiting','requested','called','serving');
-- โต๊ะหนึ่งถือคิวได้ครั้งละ 1 คิว (กัน 2 เครื่องดึงคิวชนกัน)
create unique index if not exists queue_one_active_per_desk
  on queue_tickets (desk_key) where status in ('requested','called','serving');
create index if not exists queue_tickets_day_idx on queue_tickets (event_date, branch, status);

alter table queue_desks   enable row level security;
alter table queue_tickets enable row level security;

insert into settings (key, value) values ('queue_open', 'true'::jsonb) on conflict (key) do nothing;
