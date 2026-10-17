type Step = { label: string; done: boolean };

/** ขั้นตอนภารกิจของผู้เข้าร่วม: สแกนเช็คอิน → ทำแบบประเมิน → รับตั๋วรางวัล (ไฮไลต์ขั้นปัจจุบัน) */
export default function MissionStepper({ checkedIn, surveyEnabled, surveyDone, rewardReady }: { checkedIn: boolean; surveyEnabled: boolean; surveyDone: boolean; rewardReady: boolean }) {
  const steps: Step[] = [
    { label: "สแกนเช็คอิน", done: checkedIn },
    ...(surveyEnabled ? [{ label: "ทำแบบประเมิน", done: surveyDone }] : []),
    { label: "รับตั๋วรางวัล", done: false },
  ];
  const current = rewardReady ? steps.length - 1 : steps.findIndex((s) => !s.done);
  const hint = !checkedIn ? "แสดง QR ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน" : surveyEnabled && !surveyDone ? "เช็คอินแล้ว ทำแบบประเมินเพื่อรับตั๋วรางวัล" : "แสดงตั๋วรางวัลนี้ให้เจ้าหน้าที่เพื่อรับของ";

  return (
    <section className="pp-surface p-4">
      <p className="pp-faint text-[11px] font-bold uppercase tracking-[.2em]">Mission</p>
      <ol className="mt-3 flex items-start">
        {steps.map((s, i) => {
          const on = i === current && !s.done;
          const done = s.done || (rewardReady && i === steps.length - 1);
          return (
            <li key={s.label} className="flex flex-1 flex-col items-center text-center" style={{ position: "relative" }}>
              {i > 0 && <span style={{ position: "absolute", top: 15, right: "50%", width: "100%", height: 2, background: steps[i - 1].done ? "#f15a24" : "var(--pp-step-line)" }} />}
              <span
                style={{
                  position: "relative", zIndex: 1, width: 32, height: 32, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800,
                  background: done ? "#f15a24" : on ? "var(--pp-chip-bg)" : "var(--pp-step-off-bg)",
                  border: `2px solid ${done || on ? "#f15a24" : "var(--pp-step-off-line)"}`, color: done ? "#fff" : on ? "var(--pp-nav-on-text)" : "var(--pp-step-off-text)",
                  boxShadow: on ? "0 0 0 4px var(--pp-chip-bg)" : undefined,
                }}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className="mt-2 text-[12px] leading-tight" style={{ fontWeight: on ? 700 : done ? 600 : 500, color: on ? "var(--pp-nav-on-text)" : done ? "var(--pp-text)" : "var(--pp-faint)" }}>{s.label}</span>
            </li>
          );
        })}
      </ol>
      <p className="pp-muted mt-4 text-center text-[13px]">{hint}</p>
    </section>
  );
}
