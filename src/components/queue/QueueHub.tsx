"use client";
import { useState } from "react";
import AdvisorView from "./AdvisorView";
import CallerView from "./CallerView";
import ReportView from "./ReportView";
import SetupView from "./SetupView";
import StudentView from "./StudentView";
import { useBoard } from "./useBoard";
import "./queue.css";

export type Mode = "student" | "advisor" | "caller" | "setup" | "report";
const TABS: { id: Mode; label: string }[] = [
  { id: "student", label: "🎟️ นักเรียนรับคิว" }, { id: "advisor", label: "🧑‍🏫 รุ่นพี่ประจำโต๊ะ" }, { id: "caller", label: "📣 เจ้าหน้าที่เรียกคิว" },
  { id: "setup", label: "⚙️ ตั้งค่าระบบ" }, { id: "report", label: "📊 รายงาน / Export" },
];

/** หน้าคิว Portfolio Clinic หน้าเดียว: แอดมินสลับ 5 มุมมองได้ รุ่นพี่/เจ้าหน้าที่เรียกคิวเห็นเฉพาะมุมมองของตัวเอง */
export default function QueueHub({ role, initialMode }: { role: "admin" | "advisor" | "caller"; initialMode: Mode }) {
  const isAdmin = role === "admin";
  const [mode, setMode] = useState<Mode>(initialMode);
  const { board, offline, act, reload } = useBoard(2500, !isAdmin);

  function go(m: Mode) {
    setMode(m);
    try { window.history.replaceState(null, "", `/queue?mode=${m}`); } catch { /* ไม่รองรับ history */ }
  }

  return (
    <div className="qp">
      {isAdmin && (
        <div className="top">
          <nav className="nav" aria-label="มุมมองระบบ">
            {TABS.map((t) => <button key={t.id} className={mode === t.id ? "active" : ""} onClick={() => go(t.id)}>{t.label}</button>)}
          </nav>
        </div>
      )}
      {offline && <p className="offline">เชื่อมต่อไม่ได้ชั่วคราว กำลังลองใหม่...</p>}
      {!board ? <div className="blank" style={{ marginTop: 24 }}>กำลังโหลด...</div> :
        mode === "student" ? <StudentView board={board} reload={reload} /> :
        mode === "advisor" ? <AdvisorView board={board} isAdmin={isAdmin} act={act} reload={reload} /> :
        mode === "caller" ? <CallerView board={board} act={act} /> :
        mode === "setup" ? <SetupView board={board} reload={reload} /> :
        <ReportView board={board} />}
    </div>
  );
}
