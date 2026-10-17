import Link from "next/link";

type Step = { label: string; done: boolean };

/** ขั้นตอนภารกิจของผู้เข้าร่วม: สแกนเช็คอิน → ทำแบบประเมิน → รับตั๋วรางวัล (ไฮไลต์ขั้นปัจจุบัน) */
export default function MissionStepper({ checkedIn, surveyEnabled, surveyDone, rewardReady }: { checkedIn: boolean; surveyEnabled: boolean; surveyDone: boolean; rewardReady: boolean }) {
  const steps: Step[] = [
    { label: "สแกนเช็คอิน", done: checkedIn },
    ...(surveyEnabled ? [{ label: "ทำแบบประเมิน", done: surveyDone }] : []),
    { label: "รับตั๋วรางวัล", done: false },
  ];
  const current = rewardReady ? steps.length - 1 : steps.findIndex((s) => !s.done);
  const hint = !checkedIn ? "แสดง QR ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน" : surveyEnabled && !surveyDone ? "เช็คอินแล้ว ทำแบบประเมินเพื่อรับตั๋วรางวัล" : "คุณได้รับตั๋วแลกของรางวัลแล้ว";
  const cta = !checkedIn ? null : surveyEnabled && !surveyDone ? { href: "/survey", text: "ทำแบบประเมิน" } : { href: "/reward", text: "ดูตั๋วรางวัล" };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur-md">
      <p className="text-[11px] font-bold uppercase tracking-[.2em] text-slate-500">Mission</p>
      <ol className="mt-3 flex items-start">
        {steps.map((s, i) => {
          const on = i === current && !s.done;
          const done = s.done || (rewardReady && i === steps.length - 1);
          return (
            <li key={s.label} className="flex flex-1 flex-col items-center text-center" style={{ position: "relative" }}>
              {i > 0 && <span style={{ position: "absolute", top: 15, right: "50%", width: "100%", height: 2, background: steps[i - 1].done ? "#f97316" : "#1e293b" }} />}
              <span
                style={{
                  position: "relative", zIndex: 1, width: 32, height: 32, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800,
                  background: done ? "#f97316" : on ? "rgba(249,115,22,.18)" : "#0f172a",
                  border: `2px solid ${done || on ? "#f97316" : "#334155"}`, color: done ? "#fff" : on ? "#fb923c" : "#64748b",
                  boxShadow: on ? "0 0 16px rgba(249,115,22,.65)" : undefined,
                }}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className={`mt-2 text-[12px] leading-tight ${on ? "font-bold text-orange-400" : done ? "font-semibold text-slate-200" : "text-slate-500"}`}>{s.label}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-center text-[13px] text-slate-400">{hint}</p>
      {cta && <Link href={cta.href} className="btn mt-3 w-full">{cta.text}</Link>}
    </section>
  );
}
