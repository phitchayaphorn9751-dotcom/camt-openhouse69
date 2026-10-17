import { redirect } from "next/navigation";

// ตั๋วรางวัลแสดงต่อท้ายหน้า "ตั๋วของฉัน" แล้ว
export default function RewardPage() {
  redirect("/my");
}
