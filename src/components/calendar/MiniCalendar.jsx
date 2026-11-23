"use client";

import { formatMonthTitleId, formatYmdLabelId } from "@/utils/time/wib";

const MINI_WEEKDAYS = ["S", "S", "R", "K", "J", "S", "M"];
const MINI_WEEKDAY_LABELS = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

const NAV_BUTTON =
  "grid size-11 shrink-0 place-items-center rounded-control border border-border bg-surface text-muted transition-colors hover:bg-accent hover:text-primary lg:size-9";

function ChevronIcon({ direction }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === "prev" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}

function statusSummary(dayItems) {
  const scheduled = dayItems.filter((item) => item.status === "scheduled").length;
  const uploaded = dayItems.filter((item) => item.status === "uploaded").length;
  return { scheduled, uploaded };
}

export function MiniCalendar({
  grid,
  itemsByDate,
  selectedDateWib,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
}) {
  return (
    <section
      aria-label="Kalender mini"
      className="rounded-card border border-border bg-surface p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onPrevMonth}
          aria-label="Bulan sebelumnya (kalender mini)"
          className={NAV_BUTTON}
        >
          <ChevronIcon direction="prev" />
        </button>
        <h2 className="min-w-0 truncate text-center font-primary text-base font-bold text-foreground">
          {formatMonthTitleId(grid.month)}
        </h2>
        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Bulan berikutnya (kalender mini)"
          className={NAV_BUTTON}
        >
          <ChevronIcon direction="next" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-semibold text-muted">
        {MINI_WEEKDAYS.map((day, index) => (
          <span
            key={MINI_WEEKDAY_LABELS[index]}
            className="py-1"
            title={MINI_WEEKDAY_LABELS[index]}
          >
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {grid.cells.map((cell) => {
          const dayItems = itemsByDate.get(cell.ymd) ?? [];
          const { scheduled, uploaded } = statusSummary(dayItems);
          const isSelected = cell.ymd === selectedDateWib;

          const badgeTone = isSelected
            ? "bg-primary font-bold text-primary-foreground shadow-sm"
            : cell.isTodayWib
              ? "bg-accent font-bold text-primary ring-2 ring-primary/45 ring-inset"
              : cell.inCurrentMonth
                ? "text-foreground group-hover:bg-accent"
                : "text-muted/55 group-hover:bg-accent";

          return (
            <button
              key={cell.ymd}
              type="button"
              onClick={() => onSelectDate(cell.ymd)}
              aria-pressed={isSelected}
              aria-current={cell.isTodayWib ? "date" : undefined}
              aria-label={`${formatYmdLabelId(cell.ymd)}${cell.isTodayWib ? ", hari ini" : ""}, ${dayItems.length} jadwal`}
              className="group relative flex h-11 w-full items-center justify-center lg:h-9"
            >
              <span
                className={`grid size-8 place-items-center rounded-full text-xs font-semibold transition-colors lg:size-7 ${badgeTone}`}
              >
                {cell.dayNumber}
              </span>
              {dayItems.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 flex items-center gap-0.5 lg:bottom-0"
                >
                  {scheduled > 0 && (
                    <span className="size-1.5 rounded-full bg-warning" />
                  )}
                  {uploaded > 0 && (
                    <span className="size-1.5 rounded-full bg-success" />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-[11px] font-medium text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
          Terjadwal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-success" aria-hidden="true" />
          Sudah Upload
        </span>
      </div>
    </section>
  );
}
