import EventImage from "@/components/EventImage";
import ParticipantPage from "@/components/ParticipantPage";
import { findAsset } from "@/lib/assets";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/** ข้อมูลงาน: โปสเตอร์งาน (วางไฟล์ public/poster.jpg แล้วแสดงเอง) */
export default function InfoView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const hasPoster = !!findAsset("poster");
  return (
    <ParticipantPage email={email} p={p} survey={survey} title="ข้อมูลงาน" subtitle="CAMT Nextopia">
      {hasPoster ? (
        <EventImage name="poster" link />
      ) : (
        <>
          <EventImage name="poster" />
          {process.env.NODE_ENV === "production" && (
            <section className="card p-6 text-center">
              <p className="text-[14px] text-muted">ข้อมูลงานจะแสดงที่นี่เร็วๆ นี้</p>
            </section>
          )}
        </>
      )}
    </ParticipantPage>
  );
}
