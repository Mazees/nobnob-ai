"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/Controls";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { AgendaList } from "@/components/calendar/AgendaList";
import { CalendarPostDialog } from "@/components/calendar/CalendarPostDialog";
import { CalendarSidePanel } from "@/components/calendar/CalendarSidePanel";
import { MonthGrid } from "@/components/calendar/MonthGrid";
import { calendarRequest } from "@/utils/calendar/calendarApi";
import {
  addMonthsToYm,
  buildMonthGridDays,
  formatMonthTitleId,
  formatYmdLabelId,
} from "@/utils/time/wib";

const STATUS_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "scheduled", label: "Terjadwal" },
  { id: "uploaded", label: "Sudah Upload" },
];

const VIEW_MODES = [
  { id: "month", label: "Bulan" },
  { id: "agenda", label: "Agenda" },
];

const TOOLBAR_BUTTON =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-border bg-surface px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent sm:min-h-9 sm:min-w-0";

export function CalendarWorkspace({ initialMonth, initialTodayWib }) {
  const { queryKeys } = useWorkspace();

  const [activeMonth, setActiveMonth] = useState(initialMonth);
  const [selectedDateWib, setSelectedDateWib] = useState(initialTodayWib);
  const [viewMode, setViewMode] = useState("month");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPost, setSelectedPost] = useState(null);
  const [notice, setNotice] = useState("");

  const grid = buildMonthGridDays(activeMonth, {
    todayWib: initialTodayWib,
    weekStartsOn: 1,
  });

  const calendarQuery = useQuery({
    queryKey: [...queryKeys.calendar, grid.gridFromWib, grid.gridToWib],
    queryFn: ({ signal }) =>
      calendarRequest(
        { from: grid.gridFromWib, to: grid.gridToWib },
        { signal },
      ),
    placeholderData: keepPreviousData,
  });

  const items = calendarQuery.data?.data?.items ?? [];
  const loading = calendarQuery.isPending || calendarQuery.isFetching;
  const loadError = calendarQuery.isError
    ? calendarQuery.error?.message ||
      "Gagal memuat jadwal kalender. Silakan coba lagi."
    : null;

  const filteredItems = items.filter((item) =>
    statusFilter === "all" ? true : item.status === statusFilter,
  );

  const itemsByDate = new Map();
  for (const item of filteredItems) {
    let list = itemsByDate.get(item.scheduled_date_wib);
    if (!list) {
      list = [];
      itemsByDate.set(item.scheduled_date_wib, list);
    }
    list.push(item);
  }

  const monthAgendaItems = filteredItems.filter(
    (item) =>
      item.scheduled_date_wib >= grid.monthFromWib &&
      item.scheduled_date_wib <= grid.monthToWib,
  );

  // Summary tiles always reflect the whole active month (independent of the status filter).
  const monthCounts = { scheduled: 0, uploaded: 0 };
  for (const item of items) {
    if (
      item.scheduled_date_wib < grid.monthFromWib ||
      item.scheduled_date_wib > grid.monthToWib
    ) {
      continue;
    }
    if (item.status === "scheduled") monthCounts.scheduled += 1;
    if (item.status === "uploaded") monthCounts.uploaded += 1;
  }

  const selectedDayItems = itemsByDate.get(selectedDateWib) ?? [];

  function goToMonth(nextMonth) {
    const nextSelected =
      nextMonth === initialTodayWib.slice(0, 7)
        ? initialTodayWib
        : `${nextMonth}-01`;
    setActiveMonth(nextMonth);
    setSelectedDateWib(nextSelected);
    setNotice("");
  }

  function handleRescheduled({ dateWib, timeWib, title }) {
    const targetMonth = dateWib.slice(0, 7);
    setActiveMonth(targetMonth);
    setSelectedDateWib(dateWib);
    setSelectedPost(null);
    setNotice(
      `Jadwal "${title}" diperbarui ke ${formatYmdLabelId(dateWib)}, ${timeWib} WIB.`,
    );
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-primary text-3xl font-bold sm:text-4xl">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-muted">
            Jadwal konten dalam zona waktu{" "}
            <strong className="text-foreground">
              WIB (Asia/Jakarta, UTC+7)
            </strong>
            .
          </p>
        </div>

        <div
          role="group"
          aria-label="Mode tampilan kalender"
          className="inline-flex rounded-control border border-border bg-surface p-1"
        >
          {VIEW_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              aria-pressed={viewMode === mode.id}
              onClick={() => setViewMode(mode.id)}
              className={`min-h-11 rounded-[6px] px-4 text-sm font-semibold transition-colors sm:min-h-9 ${
                viewMode === mode.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            className={TOOLBAR_BUTTON}
            onClick={() => goToMonth(addMonthsToYm(activeMonth, -1))}
          >
            ← <span className="ml-1 hidden sm:inline">Sebelumnya</span>
          </button>
          <button
            type="button"
            className={TOOLBAR_BUTTON}
            onClick={() => {
              goToMonth(initialTodayWib.slice(0, 7));
              setSelectedDateWib(initialTodayWib);
            }}
          >
            Hari ini (WIB)
          </button>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            className={TOOLBAR_BUTTON}
            onClick={() => goToMonth(addMonthsToYm(activeMonth, 1))}
          >
            <span className="mr-1 hidden sm:inline">Berikutnya</span> →
          </button>
          <span className="ml-1 font-primary text-lg font-bold text-foreground">
            {formatMonthTitleId(activeMonth)}
          </span>
        </div>

        <div
          role="group"
          aria-label="Filter status jadwal"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={statusFilter === filter.id}
              onClick={() => setStatusFilter(filter.id)}
              className={`min-h-11 rounded-full border px-3.5 text-xs font-semibold transition-colors sm:min-h-8 sm:px-3 ${
                statusFilter === filter.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 gap-5">
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground shadow-sm"
            >
              <span className="text-success">{notice}</span>
              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Tutup pemberitahuan"
                className="min-h-11 px-2 text-xs font-semibold underline underline-offset-2 sm:min-h-0 sm:px-0"
              >
                Tutup
              </button>
            </div>
          )}

          {loading && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-control border border-border bg-surface px-4 py-2.5 text-sm text-muted"
            >
              Memuat jadwal kalender WIB…
            </div>
          )}

          {loadError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm text-danger shadow-sm"
            >
              <span>{loadError}</span>
              <Button
                variant="secondary"
                onClick={() => void calendarQuery.refetch()}
              >
                Muat ulang
              </Button>
            </div>
          )}

          {viewMode === "month" ? (
            <>
              <MonthGrid
                grid={grid}
                itemsByDate={itemsByDate}
                selectedDateWib={selectedDateWib}
                onSelectDate={setSelectedDateWib}
                onSelectPost={setSelectedPost}
              />
              {!loading && !loadError && filteredItems.length === 0 && (
                <p className="rounded-card border border-border bg-surface px-4 py-4 text-sm text-muted">
                  Belum ada Post berstatus{" "}
                  {statusFilter === "all"
                    ? "Terjadwal atau Sudah Upload"
                    : statusFilter === "scheduled"
                      ? "Terjadwal"
                      : "Sudah Upload"}{" "}
                  pada bulan {formatMonthTitleId(activeMonth)}. Post berstatus{" "}
                  <strong>Draft</strong> tidak ditampilkan di kalender.
                </p>
              )}
            </>
          ) : monthAgendaItems.length === 0 && !loading && !loadError ? (
            <div className="rounded-card border border-border bg-surface p-6 text-center shadow-sm">
              <p className="font-primary text-lg font-bold text-foreground">
                Belum ada agenda pada {formatMonthTitleId(activeMonth)}
              </p>
              <p className="mt-1 text-sm text-muted">
                Jadwalkan Post terlebih dahulu atau ubah filter status/bulan untuk
                melihat agenda.
              </p>
            </div>
          ) : (
            <AgendaList
              items={monthAgendaItems}
              todayWib={initialTodayWib}
              onSelectPost={setSelectedPost}
            />
          )}
        </div>

        <CalendarSidePanel
          grid={grid}
          itemsByDate={itemsByDate}
          monthCounts={monthCounts}
          selectedDateWib={selectedDateWib}
          selectedDayItems={selectedDayItems}
          todayWib={initialTodayWib}
          onSelectDate={setSelectedDateWib}
          onPrevMonth={() => goToMonth(addMonthsToYm(activeMonth, -1))}
          onNextMonth={() => goToMonth(addMonthsToYm(activeMonth, 1))}
          onSelectPost={setSelectedPost}
        />
      </div>

      {selectedPost && (
        <CalendarPostDialog
          key={`${selectedPost.id}:${selectedPost.scheduled_at}:${selectedPost.updated_at ?? ""}`}
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onRescheduled={handleRescheduled}
        />
      )}
    </div>
  );
}
