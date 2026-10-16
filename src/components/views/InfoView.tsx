import EventImage from "@/components/EventImage";
import ParticipantPage from "@/components/ParticipantPage";
import { SLOT_OPTIONS, slotDisplay, slotKey } from "@/lib/slot";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/** ข้อมูลงาน: โปสเตอร์ + ตารางรอบเวลาเยี่ยมชม (ไฮไลต์รอบของผู้ใช้) */
export default function InfoView({ email, p, survey }: { email: string; p: P; survey: Survey }) {

  // จัดกลุ่มรอบตามวัน
  const days = new Map<string, { label: string; times: { text: string; mine: boolean }[] }>();
  for (const opt of SLOT_OPTIONS) {
    const key = slotKey(opt);
    if (!key) continue;
    const [date] = key.split(" ");
    const short = slotDisplay(opt, key); // "12 พ.ย. 2569 · 11:00 น."
    const [dayLabel, time] = short.split(" · ");
    const d = days.get(date) ?? { label: dayLabel, times: [] };
    d.times.push({ text: time, mine: p.slot === short });
    days.set(date, d);
  }

  return (
    <ParticipantPage email={email} p={p} survey={survey} title="ข้อมูลงาน" subtitle="CAMT Nextopia">
      <div className="space-y-4">
        <EventImage name="poster" link />
        <section className="card p-5">
          <h2 className="font-bold">รอบเวลาเยี่ยมชม</h2>
          <div className="mt-3 space-y-4">
            {[...days.values()].map((d) => (
              <div key={d.label}>
                <p className="text-[14px] font-semibold">{d.label}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {d.times.map((t) => (
                    <span
                      key={t.text}
                      className={`rounded-lg border px-3 py-1.5 text-[14px] font-semibold ${t.mine ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"}`}
                    >
                      {t.text}{t.mine && " · รอบของคุณ"}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ParticipantPage>
  );
}
