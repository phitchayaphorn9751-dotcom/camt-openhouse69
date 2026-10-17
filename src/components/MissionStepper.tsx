type Step = { label: string; done: boolean };

/** แถบขั้นตอนแนวนอนแบบกะทัดรัด: สแกนเช็คอิน → ทำแบบประเมิน → รับตั๋วรางวัล (ไฮไลต์ขั้นปัจจุบัน) */
export default function MissionStepper({ checkedIn, surveyEnabled, surveyDone, rewardReady }: { checkedIn: boolean; surveyEnabled: boolean; surveyDone: boolean; rewardReady: boolean }) {
  const steps: Step[] = [
    { label: "สแกนเช็คอิน", done: checkedIn },
    ...(surveyEnabled ? [{ label: "ทำแบบประเมิน", done: surveyDone }] : []),
    { label: "รับตั๋วรางวัล", done: rewardReady },
  ];
  const current = steps.findIndex((s) => !s.done);

  return (
    <ol className="flex items-center gap-1.5 px-1" aria-label="ขั้นตอน">
      {steps.map((s, i) => {
        const on = i === current;
        return (
          <li key={s.label} className="flex items-center gap-1.5" style={{ flex: i < steps.length - 1 ? "1 1 auto" : "0 0 auto" }}>
            <span
              style={{
                flex: "none", width: 22, height: 22, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800,
                background: s.done ? "#f15a24" : on ? "var(--pp-chip-bg)" : "var(--pp-step-off-bg)",
                border: `2px solid ${s.done || on ? "#f15a24" : "var(--pp-step-off-line)"}`,
                color: s.done ? "#fff" : on ? "var(--pp-nav-on-text)" : "var(--pp-step-off-text)",
              }}
            >
              {s.done ? "✓" : i + 1}
            </span>
            <span className="whitespace-nowrap text-[12px] leading-none" style={{ fontWeight: on ? 700 : 500, color: on ? "var(--pp-nav-on-text)" : s.done ? "var(--pp-text)" : "var(--pp-faint)" }}>{s.label}</span>
            {i < steps.length - 1 && <span style={{ flex: 1, minWidth: 6, height: 2, borderRadius: 2, background: s.done ? "#f15a24" : "var(--pp-step-line)" }} />}
          </li>
        );
      })}
    </ol>
  );
}
