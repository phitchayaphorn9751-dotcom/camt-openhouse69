-- กลุ่มผู้ใช้ที่ admin กำหนดเอง (รอบ 1): กลุ่ม + สมาชิก (คนหนึ่งอยู่ได้หลายกลุ่ม)
-- รันใน Supabase SQL Editor 1 ครั้ง (รันซ้ำได้ ไม่พัง)

create table if not exists user_groups (
  id          uuid primary key default gen_random_uuid(),
  label       text not null,
  color       text not null default '#ff7a00',
  sort        int  not null default 0,
  created_at  timestamptz not null default now()
);
-- ชื่อกลุ่มไม่ซ้ำกัน (ไม่สนตัวพิมพ์เล็ก/ใหญ่)
create unique index if not exists user_groups_label_key on user_groups (lower(label));

-- สมาชิกของกลุ่ม: คนเดียวอยู่ได้หลายกลุ่ม (ลบผู้เข้าร่วม = ลบสมาชิกตาม · ลบกลุ่มที่ยังมีสมาชิกไม่ได้)
create table if not exists participant_groups (
  participant_id  uuid not null references participants(id) on delete cascade,
  group_id        uuid not null references user_groups(id) on delete restrict,
  added_at        timestamptz not null default now(),
  primary key (participant_id, group_id)
);
create index if not exists participant_groups_group_idx on participant_groups (group_id);

alter table user_groups        enable row level security;
alter table participant_groups enable row level security;
