import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarSkeleton } from "@/components/PageSkeletons";
import { CalendarWorkspace } from "@/components/calendar/CalendarWorkspace";
import { getCurrentMonthWib, getTodayWib } from "@/utils/time/wib";

export const metadata = {
  title: "Calendar | NobNob",
};

async function CalendarContent() {
  await connection();
  const now = new Date();
  const todayWib = getTodayWib(now);
  const currentMonth = getCurrentMonthWib(now);

  return (
    <CalendarWorkspace
      initialMonth={currentMonth}
      initialTodayWib={todayWib}
    />
  );
}

export default function CalendarPage() {
  return (
    <Suspense
      fallback={<CalendarSkeleton />}
    >
      <CalendarContent />
    </Suspense>
  );
}
