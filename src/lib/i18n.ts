import { EN } from "./i18n-en";

export type Lang = "th" | "en";
export const LANG_COOKIE = "oh_lang";
export const DEFAULT_LANG: Lang = "th";

export const isLang = (v: unknown): v is Lang => v === "th" || v === "en";

export type TFn = (th: string, vars?: Record<string, string | number>) => string;

/**
 * แปลข้อความ: ใช้ข้อความภาษาไทยเป็นคีย์ (th → คืนค่าเดิม, en → หาคำแปลใน i18n-en.ts ไม่พบก็คืนไทยเดิม)
 * ใส่ตัวแปรด้วย {ชื่อ} เช่น t("สาขา {b}", { b: "SE" })
 */
export function makeT(lang: Lang): TFn {
  return (th, vars) => {
    const base = lang === "en" ? EN[th] ?? th : th;
    return vars ? base.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : base;
  };
}
