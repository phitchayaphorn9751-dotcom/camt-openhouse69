-- ล็อกโต๊ะต่ออุปกรณ์: เครื่องหนึ่งจับจองโต๊ะไว้ถาวร (ไม่หมดอายุ) ปล่อยได้เฉพาะแอดมิน
alter table queue_desks add column if not exists claimed_by text;
alter table queue_desks add column if not exists claimed_at timestamptz;
