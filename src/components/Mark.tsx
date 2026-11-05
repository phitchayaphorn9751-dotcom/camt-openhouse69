"use client";
import { useLang } from "@/components/LangProvider";
import type { QuestionType } from "@/lib/survey";

const ORANGE = "#ff7a00";

/** สัญลักษณ์ตัวเลือก: วงกลม = เลือกได้ข้อเดียว / สี่เหลี่ยม = เลือกได้หลายข้อ (ใช้สไตล์ในตัว เห็นชัดเจนเสมอ) */
export function Mark({ kind, checked = false, dashed = false, size = 20 }: { kind: "single" | "multi"; checked?: boolean; dashed?: boolean; size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        width: size, height: size, boxSizing: "border-box",
        border: `2px ${dashed ? "dashed" : "solid"} ${checked ? ORANGE : dashed ? "var(--line)" : "var(--muted)"}`,
        borderRadius: kind === "multi" ? Math.max(2, Math.round(size * 0.2)) : 999,
        background: checked && kind === "multi" ? ORANGE : "var(--surface)",
        color: "#fff", fontSize: size * 0.62, lineHeight: 1, fontWeight: 800,
      }}
    >
      {checked && (kind === "multi" ? "✓" : <span style={{ width: size * 0.48, height: size * 0.48, borderRadius: 999, background: ORANGE }} />)}
    </span>
  );
}

/** คำกำกับใต้คำถาม: บอกชัดว่าเลือกได้กี่ข้อ */
export function TypeHint({ type }: { type: QuestionType }) {
  const { t } = useLang();
  if (type === "single" || type === "multi") {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0, whiteSpace: "nowrap", fontSize: 13, color: "var(--muted)" }}>
        <Mark kind={type} size={14} />
        {type === "single" ? t("เลือกได้ 1 ข้อ") : t("เลือกได้หลายข้อ")}
      </span>
    );
  }
  if (type === "rating") return <span style={{ flexShrink: 0, whiteSpace: "nowrap", fontSize: 13, color: "var(--muted)" }}>{t("ให้คะแนน 1–5 ดาว")}</span>;
  return null;
}
