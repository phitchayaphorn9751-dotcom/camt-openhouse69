"use client";
import { useEffect, useState } from "react";
import type { Board } from "@/lib/queue";
import { ACTIVE } from "@/lib/queue";
import { notify } from "@/lib/toast";
import { BRANCHES, TicketCard } from "./ui";

type P = { id: string; code: string; name: string; school: string | null; level: string | null; grade: string | null };

/** ออกคิวแทนน้อง (ผู้เข้าร่วมที่เช็คอินแล้ว): ค้นหา → เลือกสาขา → รับบัตรคิว → แสดงบัตร */
export default function StudentView({ board, reload }: { board: Board; reload: () => Promise<void> }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<P[]>([]);
  const [searching, setSearching] = useState(false);
  const [person, setPerson] = useState<P | null>(null);
  const [branch, setBranch] = useState("");
  const [busy, setBusy] = useState(false);
  const [issuedId, setIssuedId] = useState<string | null>(null);

  const term = q.trim();
  useEffect(() => {
    if (term.length < 2) return;
    let dead = false;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch(`/api/participants?q=${encodeURIComponent(term)}&filter=in&limit=60`, { cache: "no-store" });
        const j = await r.json().catch(() => ({}));
        if (!dead) setFound(r.ok ? ((j.rows ?? []) as P[]).slice(0, 8) : []);
      } finally { if (!dead) setSearching(false); }
    }, 300);
    return () => { dead = true; clearTimeout(t); };
  }, [term]);

  const results = term.length >= 2 ? found : [];
  const activeOf = (id: string) => board.tickets.find((t) => t.participant_id === id && ACTIVE.includes(t.status));
  const shown = issuedId ? board.tickets.find((t) => t.id === issuedId) ?? null : person ? activeOf(person.id) ?? null : null;

  async function issue() {
    if (!person || !branch) return;
    setBusy(true);
    try {
      const r = await fetch("/api/queue/issue", { method: "POST", body: JSON.stringify({ participantId: person.id, branch }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { notify("error", "ออกคิวไม่สำเร็จ", j.error); return; }
      notify("success", `ได้รับคิว ${j.code} แล้ว`);
      setIssuedId(j.id);
      await reload();
    } finally { setBusy(false); }
  }
  function reset() { setPerson(null); setBranch(""); setIssuedId(null); setQ(""); setFound([]); }

  return (
    <section className="student-mobile">
      <div className="student-banner"><div className="student-badge">CAMT OPEN HOUSE 2026</div><div className="student-title">Portfolio <span>Clinic</span></div><p>ออกบัตรคิวแทนน้องที่เช็คอินแล้ว</p></div>
      <div className="student-form">
        {shown ? (<>
          <div className="student-intro"><b>{issuedId ? "บัตรคิวพร้อมแล้ว 🎉" : "น้องมีบัตรคิวที่ใช้งานอยู่"}</b><p>{person?.name ?? shown.name}{(person?.school ?? shown.school) ? ` · ${person?.school ?? shown.school}` : ""}</p></div>
          <TicketCard t={shown} board={board} />
          <div style={{ height: 14 }} />
          <button className="student-submit" onClick={reset}>+ ออกคิวให้คนต่อไป</button>
        </>) : (<>
          <div className="student-intro"><b>ออกบัตรคิวแทนน้อง</b><p>ค้นหาน้องที่เช็คอินแล้วด้วยชื่อ รหัส หรือโรงเรียน แล้วเลือกสาขาที่ต้องการปรึกษา</p></div>
          <div className="student-section">
            <div className="student-step"><span>01</span> เลือกน้องที่เช็คอินแล้ว</div>
            {person ? (
              <div className="student-branch on" style={{ cursor: "default" }}>
                <span className="student-branch-code" style={{ color: "var(--purple)" }}>{person.code}</span>
                <span className="student-branch-name"><b style={{ color: "var(--ink)", fontSize: 13 }}>{person.name}</b><br />{person.school ?? "—"} · ระดับชั้น {person.grade ?? person.level ?? "—"}</span>
                <button type="button" className="btn outline small" onClick={() => { setPerson(null); setBranch(""); }}>เปลี่ยน</button>
              </div>
            ) : (<>
              <input className="input" style={{ width: "100%" }} placeholder="พิมพ์ชื่อ / รหัส / โรงเรียน (อย่างน้อย 2 ตัวอักษร)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="ค้นหาผู้เข้าร่วม" />
              <div className="student-branches" style={{ marginTop: 10 }}>
                {results.map((p) => (
                  <button type="button" key={p.id} className="student-branch" onClick={() => setPerson(p)}>
                    <span className="student-branch-code" style={{ color: "var(--purple)" }}>{p.code}</span>
                    <span className="student-branch-name"><b style={{ color: "var(--ink)", fontSize: 13 }}>{p.name}</b><br />{p.school ?? "—"} · {p.grade ?? p.level ?? "—"}</span>
                    <span className="student-check">+</span>
                  </button>
                ))}
                {term.length >= 2 && !results.length && !searching && <div className="empty-small">ไม่พบน้องที่เช็คอินแล้วตามคำค้นนี้</div>}
              </div>
            </>)}
          </div>
          {person && (
            <div className="student-section">
              <div className="student-step"><span>02</span> อยากปรึกษาพอร์ตสาขาไหน?</div>
              <div className="student-branches">{BRANCHES.map((b) => (
                <button type="button" key={b.id} disabled={board.closed.includes(b.id)} onClick={() => setBranch(b.id)} className={`student-branch b-${b.id} ${branch === b.id ? "on" : ""}`} style={board.closed.includes(b.id) ? { opacity: 0.45, cursor: "not-allowed" } : undefined} aria-pressed={branch === b.id}>
                  <span className="student-branch-code">{b.id}</span>
                  <span className="student-branch-name">{b.name}<br /><b>{board.closed.includes(b.id) ? "ปิดรับปรึกษา" : `รอ ${board.waiting[b.id] ?? 0} คิว`}</b></span>
                  <span className="student-check">{branch === b.id ? "✓" : "+"}</span>
                </button>
              ))}</div>
            </div>
          )}
          <button className="student-submit" disabled={!person || !branch || busy || !board.open} onClick={() => void issue()}>{busy ? "กำลังออกคิว..." : !board.open ? "ปิดรับคิวอยู่" : <>รับบัตรคิว <span aria-hidden="true">→</span></>}</button>
          <div className="student-footnote">หลังออกคิว กรุณาแจ้งน้องให้รอเจ้าหน้าที่ประกาศเรียกหมายเลขคิวด้วยเสียง</div>
        </>)}
      </div>
    </section>
  );
}
