"use client";

import { StatusBadge } from "@/components/Controls";
import { formatYmdLabelId } from "@/utils/time/wib";

export function AgendaList({ items, todayWib, onSelectPost }) {
  const groups = [];
  const byDate = new Map();

  for (const item of items) {
    let list = byDate.get(item.scheduled_date_wib);
    if (!list) {
      list = [];
      byDate.set(item.scheduled_date_wib, list);
      groups.push({ dateWib: item.scheduled_date_wib, items: list });
    }
    list.push(item);
  }

  return (
    <div className="grid gap-3">
      {groups.map((group) => (
        <section
          key={group.dateWib}
          className="rounded-card border border-border bg-surface p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <h2 className="font-primary text-lg font-bold text-foreground">
              {formatYmdLabelId(group.dateWib)}
            </h2>
            {group.dateWib === todayWib && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-primary">
                Hari ini (WIB)
              </span>
            )}
          </div>

          <ul className="mt-3 grid gap-2">
            {group.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectPost(item)}
                  className={`flex min-h-11 w-full flex-wrap items-center justify-between gap-3 rounded-control border border-border border-l-[3px] px-3.5 py-3 text-left transition-all duration-150 hover:-translate-y-px hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                    item.status === "uploaded"
                      ? "border-l-success bg-success-soft/50 hover:bg-success-soft"
                      : "border-l-warning bg-warning-soft/50 hover:bg-warning-soft"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          item.status === "uploaded"
                            ? "text-success"
                            : "text-warning"
                        }`}
                      >
                        {item.scheduled_time_wib} WIB
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-primary">
                    {item.can_reschedule ? "Detail & Ubah Jadwal" : "Lihat Detail"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
