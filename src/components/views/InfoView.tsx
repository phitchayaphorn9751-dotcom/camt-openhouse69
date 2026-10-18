import EventImage from "@/components/EventImage";
import ParticipantPage from "@/components/ParticipantPage";
import { findAsset } from "@/lib/assets";
import type { Me } from "@/lib/me";

type P = NonNullable<NonNullable<Me>["participant"]>;

const MAJORS: { icon: string; name: string }[] = [
  { icon: "💻", name: "Software Engineering" },
  { icon: "🎨", name: "Animation and Visual Effects" },
  { icon: "📊", name: "Modern Management and Information Technology" },
  { icon: "🎮", name: "Digital Game" },
  { icon: "🤖", name: "Digital Industry Integration" },
];

/** ข้อมูลงาน: โปสเตอร์เต็มความกว้าง (วางไฟล์ public/poster.jpg) + คำอธิบายธีมงานและ 5 สาขา (เปิดจากเมนูโปรไฟล์) */
export default function InfoView({ email, p }: { email: string; p: P }) {
  const hasPoster = !!findAsset("poster");
  return (
    <ParticipantPage email={email} p={p} hero={hasPoster ? <EventImage name="poster" bleed link /> : undefined}>
      {!hasPoster && <div className="mb-4"><EventImage name="poster" /></div>}
      <div className="space-y-4">
        <section className="card p-5">
          <h2 className="text-lg font-bold text-[#1b2a4a]">Welcome to CAMT NEXTopia 🌐</h2>
          <p className="mt-2 text-[0.875rem] leading-relaxed text-muted">
            โลกที่เทคโนโลยี ความคิดสร้างสรรค์ และ AI มาบรรจบกัน เพื่อให้น้อง ๆ ได้ค้นพบและมองเห็นอนาคตของตัวเองได้ชัดขึ้นกว่าเดิม
          </p>
          <p className="mt-3 text-[0.875rem] leading-relaxed text-muted">
            ก้าวเข้าสู่เมืองแห่งอนาคต ออกสำรวจโลกหลากหลายแบบ ผ่านพื้นที่ของทั้ง 5 สาขา พร้อมสัมผัสประสบการณ์ที่มากกว่าแค่การเรียนในห้องเรียน
          </p>
        </section>
        <section className="space-y-2">
          <p className="px-1 text-[0.8125rem] font-bold uppercase tracking-[.25em] text-white/80">5 สาขา</p>
          {MAJORS.map((m) => (
            <div key={m.name} className="card flex items-center gap-3 p-3.5">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-orange-50 text-2xl">{m.icon}</span>
              <span className="text-[0.875rem] font-semibold leading-snug text-[#1b2a4a]">{m.name}</span>
            </div>
          ))}
        </section>
      </div>
    </ParticipantPage>
  );
}
