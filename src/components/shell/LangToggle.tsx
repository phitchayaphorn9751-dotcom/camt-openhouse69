"use client";
import { useLang } from "@/components/LangProvider";

/** ปุ่มสลับภาษา ไทย / EN บนหัวเว็บ */
export default function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language" className="flex shrink-0 overflow-hidden rounded-full border border-line bg-surface-2 text-[0.75rem] font-extrabold">
      {(["th", "en"] as const).map((l) => (
        <button
          key={l} type="button" onClick={() => lang !== l && setLang(l)} aria-pressed={lang === l}
          className={`px-2.5 py-2 transition-colors ${lang === l ? "bg-brand text-white" : "text-muted hover:text-ink"}`}
        >
          {l === "th" ? "ไทย" : "EN"}
        </button>
      ))}
    </div>
  );
}
