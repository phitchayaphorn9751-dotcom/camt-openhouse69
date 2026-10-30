/** พื้นหลังหน้าก่อนล็อกอิน/ลงทะเบียน: ใช้พื้นธีมของเว็บ เนื้อหาอยู่กึ่งกลาง */
export default function PageBackground({ children, top }: { children: React.ReactNode; top?: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      {top}
      <div className="relative flex min-h-dvh">
        <div className={`m-auto flex w-full max-w-md flex-col items-center px-5 pb-10 ${top ? "pt-24" : "pt-12"}`}>{children}</div>
      </div>
    </div>
  );
}
