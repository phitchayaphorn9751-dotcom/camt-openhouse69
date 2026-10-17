import EventImage from "@/components/EventImage";
import ParticipantPage from "@/components/ParticipantPage";
import { findAsset } from "@/lib/assets";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

const MAJORS: { icon: string; name: string; color: string }[] = [
  { icon: "💻", name: "Software Engineering", color: "#a855f7" },
  { icon: "🎨", name: "Animation and Visual Effects", color: "#f59e0b" },
  { icon: "📊", name: "Modern Management and Information Technology", color: "#3b82f6" },
  { icon: "🎮", name: "Digital Game", color: "#22c55e" },
  { icon: "🤖", name: "Digital Industry Integration", color: "#22d3ee" },
];

/** ข้อมูลงาน: โปสเตอร์เต็มความกว้าง (วางไฟล์ public/poster.jpg) + คำอธิบายธีมงานและ 5 สาขา */
export default function InfoView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const hasPoster = !!findAsset("poster");
  return (
    <ParticipantPage email={email} p={p} survey={survey} hero={hasPoster ? <EventImage name="poster" bleed link /> : undefined}>
      {!hasPoster && <div className="mb-4"><EventImage name="poster" /></div>}
      <div className="space-y-4">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-md">
          <h2 className="text-lg font-bold text-white">Welcome to CAMT NEXTopia 🌐</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-slate-300">
            โลกที่เทคโนโลยี ความคิดสร้างสรรค์ และ AI มาบรรจบกัน เพื่อให้น้อง ๆ ได้ค้นพบและมองเห็นอนาคตของตัวเองได้ชัดขึ้นกว่าเดิม
          </p>
          <p className="mt-3 text-[14px] leading-relaxed text-slate-300">
            ก้าวเข้าสู่เมืองแห่งอนาคต ออกสำรวจโลกหลากหลายแบบ ผ่านพื้นที่ของทั้ง 5 สาขา พร้อมสัมผัสประสบการณ์ที่มากกว่าแค่การเรียนในห้องเรียน
          </p>
        </section>
        <section className="space-y-2">
          <p className="px-1 text-[11px] font-bold uppercase tracking-[.25em] text-slate-500">5 สาขา</p>
          {MAJORS.map((m) => (
            <div
              key={m.name} className="flex items-center gap-3 rounded-2xl bg-slate-900/80 p-3.5 backdrop-blur-md"
              style={{ border: `1px solid ${m.color}55`, boxShadow: `0 0 18px ${m.color}22` }}
            >
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl text-2xl" style={{ background: `${m.color}22` }}>{m.icon}</span>
              <span className="text-[14px] font-semibold leading-snug text-white">{m.name}</span>
            </div>
          ))}
        </section>
      </div>
    </ParticipantPage>
  );
}
