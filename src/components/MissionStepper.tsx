type Step = { label: string; done: boolean };

/** แถบขั้นตอนแคปซูลโปร่งแสงบนพื้นส้ม: สแกนเช็คอิน → ทำแบบประเมิน → รับรางวัล (rewardReady = รับของแล้ว) */
export default function MissionStepper({ checkedIn, surveyEnabled, surveyDone, rewardReady }: { checkedIn: boolean; surveyEnabled: boolean; surveyDone: boolean; rewardReady: boolean }) {
  const steps: Step[] = [
    { label: "สแกนเช็คอิน", done: checkedIn },
    ...(surveyEnabled ? [{ label: "ทำแบบประเมิน", done: surveyDone }] : []),
    { label: "รับรางวัล", done: rewardReady },
  ];
  const current = steps.findIndex((s) => !s.done);

  return (
    <ol className="flex items-start rounded-2xl border border-white/25 bg-white/15 p-3 text-white backdrop-blur-md" aria-label="ขั้นตอน">
      {steps.map((s, i) => {
        const on = i === current;
        return (
          <li key={s.label} className="flex flex-1 flex-col items-center text-center" style={{ position: "relative", opacity: s.done || on ? 1 : 0.5 }}>
            {i > 0 && <span style={{ position: "absolute", top: 13, right: "50%", width: "100%", height: 2, background: steps[i - 1].done ? "#fff" : "rgba(255,255,255,.4)" }} />}
            <span
              style={{
                position: "relative", zIndex: 1, width: 28, height: 28, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 13, fontWeight: 800,
                background: s.done ? "#22c55e" : on ? "#fff" : "rgba(255,255,255,.25)", color: s.done ? "#fff" : on ? "#C85A17" : "#fff",
                boxShadow: on ? "0 0 0 4px rgba(255,255,255,.3)" : undefined,
              }}
            >
              {s.done ? "✓" : i + 1}
            </span>
            <span className="mt-1.5 text-[12px] leading-tight" style={{ fontWeight: on ? 800 : 600 }}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
