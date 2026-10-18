/** แสดงทันทีระหว่างรอข้อมูลของหน้าที่เลือก (เมนูด้านล่าง/ข้างยังอยู่) */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="กำลังโหลด">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#e6e9f0] md:h-12 md:w-12" />
        <div className="h-6 w-40 rounded-lg bg-[#e6e9f0]" />
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-[14px] bg-[#e6e9f0]" />)}
      </div>
      <div className="h-64 rounded-[14px] bg-[#e6e9f0]" />
    </div>
  );
}
