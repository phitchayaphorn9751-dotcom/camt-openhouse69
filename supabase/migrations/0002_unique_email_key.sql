-- กันผู้เข้าร่วมซ้ำจากอีเมลเดียวกัน (รันใน Supabase SQL Editor ก่อนนำเข้าข้อมูลจำนวนมาก)
create unique index if not exists participants_email_key_uniq
  on participants (email_key) where email_key is not null;
