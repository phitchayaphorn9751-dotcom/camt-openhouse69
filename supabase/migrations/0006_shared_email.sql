-- 0006: อีเมลเดียวใช้ได้หลายคน (ผู้ปกครองสมัครให้ลูกหลายคน)
-- เลิกบังคับให้ email_key ไม่ซ้ำ (ยังมี index ธรรมดา participants_email_key_idx จาก 0001 ไว้ค้นหา)
-- การกันซ้ำตอนนำเข้า/เพิ่มคน ใช้ "อีเมล + ชื่อ" ที่ฝั่งแอป
drop index if exists participants_email_key_uniq;
