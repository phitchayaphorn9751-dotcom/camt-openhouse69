-- 0007: ของรางวัลสำหรับระบบสุ่มรางวัล (ผู้ใช้กดสุ่มเองหลังเช็คอิน + ทำแบบประเมิน)
--   stock  = จำนวนชิ้นทั้งหมดที่เตรียมไว้ (NULL = ไม่จำกัด ใช้เป็นรางวัลปลอบใจ)
--   won    = จำนวนที่สุ่มได้ไปแล้ว (ระบบนับเอง แอดมินแก้จำนวน/ชื่อ/น้ำหนักไม่กระทบตัวนี้)  คงเหลือ = stock - won
--   weight = น้ำหนักโอกาส (NULL = ตามจำนวนที่เหลือ เหมือนหยิบจากถุง: ครบตามแผนพอดีเมื่อจบวัน)
--   day    = วันที่ใช้ (NULL = ทุกวัน) เช่น วันที่ 12 และ 13 พ.ย. จำนวนไม่เท่ากัน
--   active = ปิดใช้งานชั่วคราว/ถาวรได้โดยไม่ลบประวัติ
create table if not exists prizes (
  id         uuid primary key default gen_random_uuid(),
  label      text not null,
  weight     int check (weight is null or weight > 0),
  stock      int check (stock is null or stock >= 0),
  won        int not null default 0 check (won >= 0),
  day        date,
  active     boolean not null default true,
  sort       int not null default 0,
  created_at timestamptz not null default now()
);
alter table prizes enable row level security;
