-- ตั้ง/เปลี่ยน PIN ทุก role (รันใน Supabase SQL Editor)
-- 1) แก้ข้อความ 'ใส่PIN...' ทั้ง 5 ช่องเป็น PIN จริงของคุณ  2) กด Run
-- ระบบเก็บเป็นแฮช SHA-256 ไม่เก็บ PIN ตรง ๆ  (ห้ามนำ PIN จริงไปแปะในแชทหรือ commit ลง git)
-- ถ้า error ว่าไม่พบฟังก์ชัน extensions.digest ให้เปลี่ยน extensions.digest เป็น digest
insert into settings (key, value) values ('pins', jsonb_build_object(
  'admin',   encode(extensions.digest('ใส่PINแอดมิน', 'sha256'), 'hex'),
  'staff',   encode(extensions.digest('ใส่PINสตาฟเช็คอิน', 'sha256'), 'hex'),
  'caller',  encode(extensions.digest('ใส่PINจุดเรียกคิว', 'sha256'), 'hex'),
  'advisor', encode(extensions.digest('ใส่PINรุ่นพี่โต๊ะ', 'sha256'), 'hex'),
  'prize',   encode(extensions.digest('ใส่PINฝ่ายของรางวัล', 'sha256'), 'hex')
))
on conflict (key) do update set value = excluded.value;

-- เพิ่ม/เปลี่ยนเฉพาะ PIN ของ "ฝ่ายของรางวัล" โดยไม่แตะ PIN อื่น (แก้ข้อความ ใส่PINฝ่ายของรางวัล เป็นรหัสจริงก่อนรัน):
-- update settings set value = value || jsonb_build_object('prize', encode(extensions.digest('ใส่PINฝ่ายของรางวัล', 'sha256'), 'hex')) where key = 'pins';
