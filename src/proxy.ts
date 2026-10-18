import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** ต่ออายุเซสชันล็อกอิน Google ของผู้สมัครให้ใช้ได้ต่อเนื่อง */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  // getClaims ตรวจ JWT ในเครื่อง (ไม่เรียกเครือข่ายทุกหน้า) และต่ออายุเซสชันเองเมื่อใกล้หมดอายุ
  await supabase.auth.getClaims();
  return response;
}

export const config = { matcher: ["/", "/my", "/register", "/survey"] };
