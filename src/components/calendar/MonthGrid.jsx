"use client";

import { StatusBadge } from "@/components/Controls";
import { formatYmdLabelId } from "@/utils/time/wib";

const WEEKDAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function pillTone(status) {
  return status === "uploaded"
    ? "border-success/25 bg-success-soft text-success"
    : "border-warning/30 bg-warning-soft text-warning";
}

export function MonthGrid({
  grid,
  itemsByDate,
  selectedDateWib,
  onSelectDate,
  onSelectPost,
}) {
  const selectedDayItems = itemsByDate.get(selectedDateWib) ?? [];

  return (
    <div className="grid gap-4">
      <div className="overflow-hidden rounded-card border border-border bg-surface">
        <div className="grid grid-cols-7 border-b border-border bg-background text-center text-xs font-semibold text-muted">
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
                className={`min-h-[68px] border-b border-border p-1.5 transition-colors sm:min-h-[118px] sm:p-2 ${
                  index % 7 === 6 ? "" : "border-r"
                } ${
                  cell.inCurrentMonth ? "bg-surface" : "bg-background/60 text-muted"
                } ${isSelected ? "ring-2 ring-inset ring-primary" : ""}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectDate(cell.ymd)}
                    aria-label={`Pilih tanggal ${formatYmdLabelId(cell.ymd)} (${dayItems.length} jadwal)`}
                    aria-pressed={isSelected}
                    className={`inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                      cell.isTodayWib
                        ? "bg-primary text-primary-foreground"
                        : isSelected
                          ? "bg-accent text-primary"
                          : "hover:bg-accent"
                    }`}
                  >
                    {cell.dayNumber}
                  </button>

                  {dayItems.length > 0 && (
                    <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-primary sm:hidden">
                      {dayItems.length}
                    </span>
                  )}

                  {cell.isTodayWib && (
                    <span className="hidden text-[10px] font-semibold text-primary sm:inline">
                      Hari ini
                    </span>
                  )}
                </div>

                <ul className="mt-1.5 hidden gap-1 sm:grid">
                  {visibleDesktop.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectPost(item)}
                        className={`flex w-full items-center gap-1.5 rounded-[6px] border px-1.5 py-1 text-left text-[11px] leading-tight transition-opacity hover:opacity-85 ${pillTone(item.status)}`}
                      >
                        <span className="shrink-0 font-bold">{item.scheduled_time_wib}</span>
                        <span className="min-w-0 truncate font-medium">{item.title}</span>
                      </button>
                    </li>
                  ))}
                  {extraCount > 0 && (
                    <li>
                      <button
                        type="button"
                        onClick={() => onSelectDate(cell.ymd)}
                        className="w-full rounded-[6px] px-1.5 py-0.5 text-left text-[11px] font-semibold text-primary hover:bg-accent"
                      >
                        +{extraCount} jadwal lagi
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <section
        aria-label="Daftar jadwal tanggal terpilih"
        className="rounded-card border border-border bg-surface p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-primary text-lg font-bold">
            Jadwal {formatYmdLabelId(selectedDateWib)} (WIB)
          </h2>
          <span className="text-xs font-medium text-muted">
            {selectedDayItems.length} konten
          </span>
        </div>

        {selectedDayItems.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            Tidak ada konten terjadwal pada tanggal ini.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {selectedDayItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectPost(item)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-background px-3.5 py-2.5 text-left transition-colors hover:bg-accent"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-primary">
                      {item.scheduled_time_wib} WIB
                    </p>
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} />
                    <span className="text-xs font-semibold text-primary">Detail</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
