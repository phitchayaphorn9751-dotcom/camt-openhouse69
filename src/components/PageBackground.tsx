/** พื้นหลังส้มเต็มจอพร้อมลวดลาย เนื้อหาอยู่กึ่งกลาง (เลื่อนได้ถ้าสูงเกินจอ) top = แถบด้านบน (ถ้ามี) */
export default function PageBackground({ children, top }: { children: React.ReactNode; top?: React.ReactNode }) {
  return (
    <div className="bg-brand-gradient hero relative min-h-dvh text-white">
      <div className="hero-grid" aria-hidden />
      <div className="hero-blob hero-blob-a" aria-hidden />
      <div className="hero-blob hero-blob-b" aria-hidden />
      <div className="hero-ring hero-ring-a" aria-hidden />
      <div className="hero-ring hero-ring-b" aria-hidden />
      {top}
      <div className="relative flex min-h-dvh">
        <div className={`m-auto flex w-full max-w-md flex-col items-center px-5 pb-10 ${top ? "pt-20" : "pt-10"}`}>{children}</div>
      </div>
    </div>
  );
}
