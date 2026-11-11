-- แบบประเมิน 15 ข้อ (ปิดอยู่ — เปิดใช้งานที่ /admin/survey หลังตรวจแล้ว)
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
   "required": true,
   "section": "ส่วนที่ 1 ภาพรวมของงาน"
  },
  {
   "id": "q_b_1",
   "type": "rating",
   "label": "Animation and Visual Effects",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_b_2",
   "type": "rating",
   "label": "Digital Game",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_b_3",
   "type": "rating",
   "label": "Modern Management and Information Technology",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_b_4",
   "type": "rating",
   "label": "Software Engineering",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_b_5",
   "type": "rating",
   "label": "Digital Industry Integration",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_s_1",
   "type": "rating",
   "label": "ICAT Studio",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_s_2",
   "type": "rating",
   "label": "CGRAPH Studio",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_s_3",
   "type": "rating",
   "label": "NAPLAB Game Studio",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_e_1",
   "type": "rating",
   "label": "Portfolio Clinic",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_e_2",
   "type": "rating",
   "label": "Fortal Interactive",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_e_3",
   "type": "rating",
   "label": "CAMT Cosplay Club",
   "required": true,
   "section": "ส่วนที่ 2 ให้ดาวแต่ละบูธ"
  },
  {
   "id": "q_interest",
   "type": "single",
   "label": "คุณสนใจเรียนต่อที่ CAMT มากแค่ไหน",
   "required": true,
   "section": "ส่วนที่ 3 ความสนใจเรียนต่อ",
   "options": [
    "สนใจมาก",
    "สนใจ",
    "ยังไม่แน่ใจ",
    "ไม่สนใจ"
   ]
  },
  {
   "id": "q_programs",
   "type": "multi",
   "label": "สาขาที่สนใจ (เลือกได้หลายข้อ)",
   "required": false,
   "section": "ส่วนที่ 3 ความสนใจเรียนต่อ",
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
   "required": false,
   "section": "ส่วนที่ 4 ข้อเสนอแนะ"
  }
 ]
}
$json$::jsonb)
on conflict (key) do update set value = excluded.value;
