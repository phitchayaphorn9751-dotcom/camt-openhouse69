/**
 * ดึงข้อมูลทั้งหมดแบบแบ่งหน้า: Supabase/PostgREST ตัดผลลัพธ์ที่ 1,000 แถวต่อคำขอ (แม้ใส่ .limit(20000)) จึงต้องวนดึงทีละหน้า
 * build() ต้องคืน query ใหม่ทุกครั้งและมี .order(...) ที่คงที่ (ไม่งั้นแถวอาจซ้ำ/หายระหว่างหน้า)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchAll<T = any>(build: () => any, opts: { page?: number; max?: number } = {}): Promise<{ data: T[]; error: { message?: string } | null }> {
  const page = opts.page ?? 1000;
  const max = opts.max ?? 100_000;
  const out: T[] = [];
  for (let from = 0; from < max; from += page) {
    const { data, error } = await build().range(from, from + page - 1);
    if (error) return { data: out, error };
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < page) break;
  }
  return { data: out, error: null };
}
