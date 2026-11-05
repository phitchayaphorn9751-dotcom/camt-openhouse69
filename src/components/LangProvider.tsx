"use client";
import { createContext, useCallback, useContext, useMemo } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, makeT, type Lang, type TFn } from "@/lib/i18n";

type Ctx = { lang: Lang; t: TFn; setLang: (l: Lang) => void };
const LangCtx = createContext<Ctx>({ lang: "th", t: makeT("th"), setLang: () => {} });

/** ให้คอมโพเนนต์ฝั่งไคลเอนต์ใช้ภาษาเดียวกับเซิร์ฟเวอร์ และสลับภาษาได้ (เก็บในคุกกี้ 1 ปี แล้วรีเฟรชหน้า) */
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const router = useRouter();
  const setLang = useCallback((l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    router.refresh();
  }, [router]);
  const value = useMemo(() => ({ lang, t: makeT(lang), setLang }), [lang, setLang]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
