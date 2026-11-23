"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/Controls";
import { MiniCalendar } from "@/components/calendar/MiniCalendar";
import { formatMonthTitleId, formatYmdLabelId } from "@/utils/time/wib";

function SummaryTile({ label, count, tone }) {
  return (
    <div className={`rounded-card border px-4 py-3 ${tone.surface}`}>
      <p className={`text-xs font-semibold ${tone.label}`}>{label}</p>
      <p
        className={`mt-1 font-primary text-3xl leading-none font-bold ${tone.count}`}
      >
        {count}
      </p>
      <p className="mt-1 text-[11px] text-muted">Post bulan ini</p>
    </div>
  );
}

function DayAgenda({ dateWib, todayWib, items, onSelectPost }) {
  return (
    <section
      aria-label="Agenda tanggal terpilih"
      className="rounded-card border border-border bg-surface p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
            Agenda (WIB)
          </p>
          <h2 className="font-primary text-base font-bold text-foreground">
            {formatYmdLabelId(dateWib)}
          </h2>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-primary">
            {items.length} konten
          </span>
          {dateWib === todayWib && (
            <span className="text-[11px] font-semibold text-primary">
              Hari ini
            </span>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-3 rounded-control border border-dashed border-border bg-background px-3 py-4 text-center text-sm text-muted">
          Tidak ada konten terjadwal pada tanggal ini.
        </p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelectPost(item)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-control border border-border border-l-[3px] px-3 py-2.5 text-left transition-all duration-150 hover:-translate-y-px hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                  item.status === "uploaded"
                    ? "border-l-success bg-success-soft/60 hover:bg-success-soft"
                    : "border-l-warning bg-warning-soft/60 hover:bg-warning-soft"
                }`}
              >
                <span className="min-w-0">
                  <span
                    className={`block text-xs font-bold ${
                      item.status === "uploaded" ? "text-success" : "text-warning"
                    }`}
                  >
                    {item.scheduled_time_wib} WIB
                  </span>
                  <span className="block truncate text-sm font-semibold text-foreground">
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
    <aside aria-label="Panel samping kalender" className="grid content-start gap-4">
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
        className="grid gap-3"
      >
        <div className="grid grid-cols-2 gap-3">
          <SummaryTile
            label="Terjadwal"
            count={monthCounts.scheduled}
            tone={{
              surface: "border-warning/20 bg-warning-soft",
              label: "text-warning",
              count: "text-warning",
            }}
          />
          <SummaryTile
            label="Sudah Upload"
            count={monthCounts.uploaded}
            tone={{
              surface: "border-success/20 bg-success-soft",
              label: "text-success",
              count: "text-success",
            }}
          />
        </div>
        <Link
          href="/dashboard/posts"
          className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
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
