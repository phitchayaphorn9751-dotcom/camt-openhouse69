import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Supabase client ฝั่งเซิร์ฟเวอร์ที่อ่านเซสชันล็อกอิน Google ของผู้สมัครจาก cookie */
export async function authClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(list) {
          try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
        },
      },
    },
  );
}
