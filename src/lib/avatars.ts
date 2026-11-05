/**
 * ตัวละครประจำตัวผู้เข้าร่วม = หัวของตัวละคร CAMTcha 5 สาขา (จากโปรเจกต์ CAMT-nextopia-Map โฟลเดอร์ animation/front)
 * ไฟล์อยู่ใน public/avatars/ (PNG พื้นโปร่งใส 384px) เปลี่ยนรูปได้โดยแทนที่ไฟล์ชื่อเดิม
 * เลือกตัวตามสาขาที่ผู้เข้าร่วมสนใจ (ถ้าเลือกไว้) ไม่มี = สุ่มจากรหัสผู้เข้าร่วม (ได้ตัวเดิมทุกครั้ง)
 */
export const AVATAR_BY_BRANCH: Record<string, string> = {
  SE: "/avatars/se.png",
  MMIT: "/avatars/mmit.png",
  DII: "/avatars/dii.png",
  DG: "/avatars/dg.png",
  ANI: "/avatars/ani.png",
};
export const AVATARS: string[] = Object.values(AVATAR_BY_BRANCH);
