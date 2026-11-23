"use client";

import { formatYmdLabelId } from "@/utils/time/wib";

const WEEKDAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

// Diagonal hatch for leading/trailing days that belong to adjacent months.
const OUT_OF_MONTH_STYLE = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, color-mix(in srgb, var(--color-primary) 9%, transparent) 0, color-mix(in srgb, var(--color-primary) 9%, transparent) 1px, transparent 1px, transparent 7px)",
};

function pillTone(status) {
  return status === "uploaded"
    ? "border-l-success bg-success-soft hover:bg-success-soft hover:shadow-sm"
    : "border-l-warning bg-warning-soft hover:bg-warning-soft hover:shadow-sm";
}

function timeTone(status) {
  return status === "uploaded" ? "text-success" : "text-warning";
}

export function MonthGrid({
  grid,
  itemsByDate,
  selectedDateWib,
  onSelectDate,
  onSelectPost,
}) {
  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface shadow-sm">
      <div className="grid grid-cols-7 border-b border-border bg-sidebar-surface text-center text-xs font-semibold text-sidebar-foreground">
        {WEEKDAY_HEADERS.map((day) => (
          <div key={day} className="px-2 py-2.5">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {grid.cells.map((cell, index) => {
          const dayItems = itemsByDate.get(cell.ymd) ?? [];
          const isSelected = cell.ymd === selectedDateWib;
          const visibleDesktop = dayItems.slice(0, 3);
          const extraCount = dayItems.length - visibleDesktop.length;

          return (
            <div
              key={cell.ymd}
              style={cell.inCurrentMonth ? undefined : OUT_OF_MONTH_STYLE}
              className={`relative min-h-[72px] border-b border-border p-1.5 transition-colors sm:min-h-[124px] sm:p-2 ${
                index % 7 === 6 ? "" : "border-r"
              } ${
                cell.inCurrentMonth
                  ? "bg-surface"
                  : "bg-background text-muted/70"
              } ${isSelected ? "z-10 ring-2 ring-inset ring-primary" : ""}`}
            >
              {/* Mobile: whole cell is the tap target (>= 44px). */}
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => onSelectDate(cell.ymd)}
                className="absolute inset-0 sm:hidden"
              />

              <div className="relative flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onSelectDate(cell.ymd)}
                  aria-label={`Pilih tanggal ${formatYmdLabelId(cell.ymd)} (${dayItems.length} jadwal)`}
                  aria-pressed={isSelected}
                  className={`inline-flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors sm:size-7 ${
                    cell.isTodayWib
                      ? "bg-primary text-primary-foreground"
                      : isSelected
                        ? "bg-accent text-primary"
                        : cell.inCurrentMonth
                          ? "hover:bg-accent"
                          : "text-muted/80 hover:bg-accent"
                  }`}
                >
                  {cell.dayNumber}
                </button>

                {dayItems.length > 0 && (
                  <span className="pointer-events-none rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-primary sm:hidden">
                    {dayItems.length}
                  </span>
                )}

                {cell.isTodayWib && (
                  <span className="hidden rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-primary sm:inline">
                    Hari ini
                  </span>
                )}
              </div>

              <ul className="relative mt-1.5 hidden gap-1 sm:grid">
                {visibleDesktop.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectPost(item)}
                      title={`${item.scheduled_time_wib} WIB · ${item.title}`}
                      className={`flex w-full items-center gap-1.5 rounded-[6px] border border-transparent border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight transition-all duration-150 hover:-translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${pillTone(item.status)}`}
                    >
                      <span
                        className={`shrink-0 font-bold tabular-nums ${timeTone(item.status)}`}
                      >
                        {item.scheduled_time_wib}
                      </span>
                      <span className="min-w-0 truncate font-medium text-foreground">
                        {item.title}
                      </span>
                    </button>
                  </li>
                ))}
                {extraCount > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => onSelectDate(cell.ymd)}
                      className="w-full rounded-[6px] px-1.5 py-0.5 text-left text-[11px] font-semibold text-primary transition-colors hover:bg-accent"
                    >
                      +{extraCount} lagi
                    </button>
                  </li>
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
