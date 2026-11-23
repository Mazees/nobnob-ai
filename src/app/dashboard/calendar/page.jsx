import { connection } from "next/server";
import { Suspense } from "react";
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
      fallback={
        <div className="grid gap-4" role="status">
          <h1 className="font-primary text-3xl font-bold sm:text-4xl">
            Calendar
          </h1>
          <div className="rounded-card border border-border bg-surface p-6 text-sm text-muted">
            Memuat kalender…
          </div>
        </div>
      }
    >
      <CalendarContent />
    </Suspense>
  );
}
