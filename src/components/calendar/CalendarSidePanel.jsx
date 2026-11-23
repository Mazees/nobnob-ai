"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/Controls";
import { MiniCalendar } from "@/components/calendar/MiniCalendar";
import { formatMonthTitleId, formatYmdLabelId } from "@/utils/time/wib";

function SummaryTile({ label, count, tone }) {
  return (
    <div className={`rounded-card border px-3.5 py-2.5 ${tone.surface}`}>
      <p className={`text-xs font-semibold ${tone.label}`}>{label}</p>
      <p
        className={`mt-1 font-primary text-2xl leading-none font-bold ${tone.count}`}
      >
        {count}
      </p>
    </div>
  );
}

function DayAgenda({ dateWib, todayWib, items, onSelectPost }) {
  return (
    <section
      aria-label="Agenda tanggal terpilih"
      className="min-w-0 rounded-card border border-border bg-surface p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate font-primary text-sm font-bold text-foreground">
          {formatYmdLabelId(dateWib)}
        </h2>
        <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-primary">
          {items.length} konten
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-2.5 rounded-control border border-dashed border-border bg-background px-3 py-3 text-center text-xs text-muted">
          Tidak ada jadwal.
        </p>
      ) : (
        <ul className="mt-2.5 grid min-w-0 gap-1.5">
          {items.map((item) => (
            <li key={item.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelectPost(item)}
                className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-control border border-border border-l-[3px] bg-surface px-2.5 py-2 text-left transition-colors ${
                  item.status === "uploaded"
                    ? "border-l-success hover:bg-background/80"
                    : "border-l-warning hover:bg-background/80"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-[11px] font-bold ${
                      item.status === "uploaded" ? "text-success" : "text-warning"
                    }`}
                  >
                    {item.scheduled_time_wib} WIB
                  </span>
                  <span className="block truncate text-xs font-semibold text-foreground">
                    {item.title}
                  </span>
                </span>
                <StatusBadge status={item.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function CalendarSidePanel({
  grid,
  itemsByDate,
  monthCounts,
  selectedDateWib,
  selectedDayItems,
  todayWib,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onSelectPost,
}) {
  return (
    <aside aria-label="Panel samping kalender" className="grid min-w-0 content-start gap-3">
      <MiniCalendar
        grid={grid}
        itemsByDate={itemsByDate}
        selectedDateWib={selectedDateWib}
        onSelectDate={onSelectDate}
        onPrevMonth={onPrevMonth}
        onNextMonth={onNextMonth}
      />

      <section
        aria-label={`Ringkasan ${formatMonthTitleId(grid.month)}`}
        className="grid gap-2.5"
      >
        <div className="grid grid-cols-2 gap-2.5">
          <SummaryTile
            label="Terjadwal"
            count={monthCounts.scheduled}
            tone={{
              surface: "border-border bg-surface",
              label: "text-muted",
              count: "text-warning",
            }}
          />
          <SummaryTile
            label="Sudah Upload"
            count={monthCounts.uploaded}
            tone={{
              surface: "border-border bg-surface",
              label: "text-muted",
              count: "text-success",
            }}
          />
        </div>
        <Link
          href="/dashboard/posts"
          className="inline-flex h-9 items-center justify-center rounded-control bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          + Buat Post
        </Link>
      </section>

      <DayAgenda
        dateWib={selectedDateWib}
        todayWib={todayWib}
        items={selectedDayItems}
        onSelectPost={onSelectPost}
      />
    </aside>
  );
}
