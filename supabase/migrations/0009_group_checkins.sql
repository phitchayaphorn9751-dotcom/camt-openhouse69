-- 0009: เช็คอินแยกต่อกลุ่ม (เหมือนระบบ CAMT Digital Contest)
--   ตาราง checkins เดิม = เช็คอินงาน Open House (ข้อมูลเดิมคงอยู่ ไม่ถูกแก้)
--   ตารางนี้เก็บเช็คอินของ "งานของแต่ละกลุ่ม" แยกกัน: คนเดียวกันเช็คอินได้กลุ่มละ 1 ครั้ง และไม่กระทบสถานะเช็คอินงาน Open House
create table if not exists group_checkins (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id) on delete cascade,
  group_id       uuid not null references user_groups(id) on delete cascade,
  checked_in_at  timestamptz not null default now(),
  station        text,
  staff          text,
  method         text not null default 'qr' check (method in ('qr','manual')),
  unique (participant_id, group_id)
);
create index if not exists group_checkins_group_idx on group_checkins (group_id, checked_in_at desc);
alter table group_checkins enable row level security;
notify pgrst, 'reload schema';
