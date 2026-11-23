"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/Controls";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { AgendaList } from "@/components/calendar/AgendaList";
import { CalendarPostDialog } from "@/components/calendar/CalendarPostDialog";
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

  function handleChangeMonth(nextMonth, nextSelectedDate) {
    setActiveMonth(nextMonth);
    setSelectedDateWib(nextSelectedDate);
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
          <button
            type="button"
            aria-pressed={viewMode === "month"}
            onClick={() => setViewMode("month")}
            className={`rounded-[6px] px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              viewMode === "month"
                ? "bg-primary text-primary-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            Bulan
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "agenda"}
            onClick={() => setViewMode("agenda")}
            className={`rounded-[6px] px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              viewMode === "agenda"
                ? "bg-primary text-primary-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            Agenda
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            aria-label="Bulan sebelumnya"
            onClick={() => {
              const prev = addMonthsToYm(activeMonth, -1);
              handleChangeMonth(prev, `${prev}-01`);
            }}
          >
            ← Sebelumnya
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              handleChangeMonth(initialTodayWib.slice(0, 7), initialTodayWib)
            }
          >
            Hari ini (WIB)
          </Button>
          <Button
            variant="secondary"
            aria-label="Bulan berikutnya"
            onClick={() => {
              const next = addMonthsToYm(activeMonth, 1);
              handleChangeMonth(next, `${next}-01`);
            }}
          >
            Berikutnya →
          </Button>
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
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                statusFilter === filter.id
                  ? "border-primary bg-accent text-primary"
                  : "border-border bg-background text-muted hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-success/30 bg-success-soft px-4 py-3 text-sm font-medium text-success"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Tutup pemberitahuan"
            className="text-xs font-semibold underline underline-offset-2"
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-coral-soft px-4 py-3 text-sm text-danger"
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
        <div className="rounded-card border border-border bg-surface p-6 text-center">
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
