-- 0008: ประวัติการเติม/ปรับจำนวนของรางวัล (เติมวันไหน เวลาไหน เท่าไหร่) — เก็บแม้ลบรางวัลไปแล้ว (เก็บชื่อไว้ในแถว)
create table if not exists prize_stock_log (
  id          uuid primary key default gen_random_uuid(),
  prize_id    uuid,
  label       text not null,
  delta       int not null,          -- + เติม / − ลด
  stock_after int,                   -- จำนวนรวมของรางวัลนั้นหลังปรับ
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists prize_stock_log_created_idx on prize_stock_log (created_at desc);
alter table prize_stock_log enable row level security;
