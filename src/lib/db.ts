import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// ยังไม่ใช้ชนิดที่สร้างจากสคีมา (supabase gen types) จึงใช้ any ไปก่อน
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let client: SupabaseClient<any, "public", any> | null = null;

/** ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น (service role ข้าม RLS) */
export function db() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY is not set");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

export type Participant = {
  id: string; code: string; name: string; email: string | null; phone: string | null;
  school: string | null; source: "form" | "walkin" | "admin"; created_at: string;
};
export type Checkin = { checked_in_at: string; station: string | null; staff: string | null; method: "qr" | "manual" };
