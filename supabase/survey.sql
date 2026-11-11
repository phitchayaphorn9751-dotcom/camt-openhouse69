-- แบบประเมิน 17 ข้อ (ปิดอยู่ — เปิดใช้งานที่ /admin/survey หลังตรวจแล้ว)
insert into settings (key, value) values ('survey', $json$
{
 "enabled": false,
 "title": "แบบประเมินความพึงพอใจ CAMT Nextopia",
 "description": "ขอบคุณที่มาร่วมงาน กรุณาตอบแบบประเมินเพื่อรับตั๋วแลกของรางวัล",
 "questions": [
  {
   "id": "q_overall",
   "type": "rating",
   "label": "ความพึงพอใจโดยรวมต่องาน CAMT Nextopia",
   "section": "ประเมินความพึงพอใจ",
   "required": true,
   "group": "ภาพรวมของงาน"
  },
  {
   "id": "q_b_1",
   "type": "rating",
   "label": "Animation and Visual Effects — โชว์ Showreel, Playground & โมเดล 3D Printing",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม 5 สาขาวิชา",
   "required": true
  },
  {
   "id": "q_b_2",
   "type": "rating",
   "label": "Digital Game — Quest Mode, PC Games, VR & Racing Simulator",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม 5 สาขาวิชา",
   "required": true
  },
  {
   "id": "q_b_3",
   "type": "rating",
   "label": "Modern Management and Information Technology (MMIT) — Career Match & Business Management Battle บอร์ดเกม",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม 5 สาขาวิชา",
   "required": true
  },
  {
   "id": "q_b_4",
   "type": "rating",
   "label": "Software Engineering (SE) — Reboot the Core ไหวพริบโค้ดดิ้ง & Project Showcase",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม 5 สาขาวิชา",
   "required": true
  },
  {
   "id": "q_b_5",
   "type": "rating",
   "label": "Digital Industry Integration (DII) — Company Match ผสานอุตสาหกรรมดิจิทัล & Innovation",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม 5 สาขาวิชา",
   "required": true
  },
  {
   "id": "q_b_6",
   "type": "rating",
   "label": "ICAT Studio — ทดลองเล่นเกม & เบื้องหลัง Whisper of Anima",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม Experience Studio",
   "required": true
  },
  {
   "id": "q_b_7",
   "type": "rating",
   "label": "CGRAPH Studio — เรียนรู้การสร้างสรรค์ Art Toy สู่ผลงานจริง",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม Experience Studio",
   "required": true
  },
  {
   "id": "q_b_8",
   "type": "rating",
   "label": "NAPLAB Game Studio — สัมผัสโลก VR & เวิร์กช็อปพัฒนาเกมจริง",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม Experience Studio",
   "required": true
  },
  {
   "id": "q_b_9",
   "type": "rating",
   "label": "Portfolio Clinic — ปรึกษารุ่นพี่ทั้ง 5 สาขา ติวเทคนิคทำพอร์ตแบบเจาะลึก",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม Special Event",
   "required": true
  },
  {
   "id": "q_b_10",
   "type": "rating",
   "label": "Fortal Interactive — สนามรบเกม Phygital VR Arena สุดล้ำ",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม Special Event",
   "required": true
  },
  {
   "id": "q_b_11",
   "type": "rating",
   "label": "CAMT Cosplay Club — โชว์สุดพิเศษ & ถ่ายภาพร่วมกับเหล่าคอสเพลย์",
   "section": "ประเมินความพึงพอใจ",
   "group": "กลุ่ม Special Event",
   "required": true
  },
  {
   "id": "q_fav",
   "type": "single",
   "label": "บูธสาขาวิชา หรือกิจกรรมใดที่ท่านชื่นชอบและประทับใจมากที่สุด? (เลือก 1 รายการ)",
   "section": "บูธที่ประทับใจที่สุด",
   "options": [
    "## กลุ่ม 5 สาขาวิชา",
    "Animation and Visual Effects — โชว์ Showreel, Playground & โมเดล 3D Printing",
    "Digital Game — Quest Mode, PC Games, VR & Racing Simulator",
    "Modern Management and Information Technology (MMIT) — Career Match & Business Management Battle บอร์ดเกม",
    "Software Engineering (SE) — Reboot the Core ไหวพริบโค้ดดิ้ง & Project Showcase",
    "Digital Industry Integration (DII) — Company Match ผสานอุตสาหกรรมดิจิทัล & Innovation",
    "## กลุ่ม Experience Studio",
    "ICAT Studio — ทดลองเล่นเกม & เบื้องหลัง Whisper of Anima",
    "CGRAPH Studio — เรียนรู้การสร้างสรรค์ Art Toy สู่ผลงานจริง",
    "NAPLAB Game Studio — สัมผัสโลก VR & เวิร์กช็อปพัฒนาเกมจริง",
    "## กลุ่ม Special Event",
    "Portfolio Clinic — ปรึกษารุ่นพี่ทั้ง 5 สาขา ติวเทคนิคทำพอร์ตแบบเจาะลึก",
    "Fortal Interactive — สนามรบเกม Phygital VR Arena สุดล้ำ",
    "CAMT Cosplay Club — โชว์สุดพิเศษ & ถ่ายภาพร่วมกับเหล่าคอสเพลย์"
   ],
   "required": true
  },
  {
   "id": "q_fav_why",
   "type": "text",
   "label": "เหตุผลที่ประทับใจ",
   "section": "บูธที่ประทับใจที่สุด",
   "required": false
  },
  {
   "id": "q_interest",
   "type": "single",
   "label": "คุณสนใจเรียนต่อที่ CAMT มากแค่ไหน",
   "section": "ความสนใจเรียนต่อและข้อเสนอแนะ",
   "options": [
    "สนใจมาก",
    "สนใจ",
    "ยังไม่แน่ใจ",
    "ไม่สนใจ"
   ],
   "required": true
  },
  {
   "id": "q_programs",
   "type": "multi",
   "label": "สาขาที่สนใจ (เลือกได้หลายข้อ)",
   "section": "ความสนใจเรียนต่อและข้อเสนอแนะ",
   "required": false,
   "options": [
    "Animation and Visual Effects",
    "Digital Game",
    "Modern Management and Information Technology",
    "Software Engineering",
    "Digital Industry Integration"
   ]
  },
  {
   "id": "q_comment",
   "type": "text",
   "label": "ข้อเสนอแนะเพิ่มเติม",
   "section": "ความสนใจเรียนต่อและข้อเสนอแนะ",
   "required": false
  }
 ]
}
$json$::jsonb)
on conflict (key) do update set value = excluded.value;
