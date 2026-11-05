import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, isLang, makeT, type Lang, type TFn } from "./i18n";

/** ภาษาที่ผู้ใช้เลือก (คุกกี้ oh_lang) ใช้ในเซิร์ฟเวอร์คอมโพเนนต์ */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : DEFAULT_LANG;
}

export async function getT(): Promise<TFn> {
  return makeT(await getLang());
}
