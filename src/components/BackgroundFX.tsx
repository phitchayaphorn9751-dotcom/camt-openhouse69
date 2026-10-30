/** ฉากหลังตามโปสเตอร์: ลูกบาศก์แก้วเรืองแสงลอย ดาว และแสงเส้นขอบฟ้าสีส้มด้านล่าง (ไม่รับการคลิก ไม่กินพื้นที่) */
const CUBES = [
  { x: "6%", y: "14%", s: 64, c: "#9a7bff", r: -14, d: 0 },
  { x: "88%", y: "10%", s: 48, c: "#4aa8ff", r: 18, d: 2 },
  { x: "80%", y: "46%", s: 78, c: "#ff7a2f", r: -8, d: 4 },
  { x: "3%", y: "58%", s: 52, c: "#34d399", r: 22, d: 1 },
  { x: "46%", y: "4%", s: 38, c: "#ffd45a", r: 12, d: 3 },
  { x: "62%", y: "78%", s: 58, c: "#9a7bff", r: -20, d: 5 },
];

export default function BackgroundFX() {
  return (
    <div aria-hidden className="fx">
      <div className="fx-stars" />
      {CUBES.map((c, i) => (
        <i key={i} className="fx-cube" style={{ left: c.x, top: c.y, width: c.s, height: c.s, ["--c" as string]: c.c, ["--r" as string]: `${c.r}deg`, animationDelay: `-${c.d * 2.3}s` }} />
      ))}
      <div className="fx-horizon" />
    </div>
  );
}
