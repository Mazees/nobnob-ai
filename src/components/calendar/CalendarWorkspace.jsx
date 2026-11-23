"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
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
  "inline-flex h-8 items-center justify-center rounded-control border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:bg-background";

const HARDCODED_CALENDAR_ITEMS = [
  {
    id: "sim-cal-1",
    title: "Behind The Scenes: Racikan Kopi Susu Aren",
    content: "Proses pembuatan menu signature NobNob dari biji kopi lokal pilihan.",
    duration_seconds: 45,
    caption: "Rahasia di balik manis dan gurihnya Kopi Susu Aren NobNob! ☕✨ #nobnob #kopisusu",
    hashtags: ["#nobnob", "#kopisusu", "#kulinerlokal"],
    scheduled_at: "2026-11-04T07:00:00.000Z",
    scheduled_date_wib: "2026-11-04",
    scheduled_time_wib: "14:00",
    status: "uploaded",
    status_label: "Sudah Upload",
    video_url: "https://www.tiktok.com/@kedainobnob/video/7438291045678901001",
    video_id: "7438291045678901001",
    can_reschedule: false,
    updated_at: "2026-11-04T07:05:00.000Z",
  },
  {
    id: "sim-cal-2",
    title: "Promo Weekend: Beli 1 Gratis 1 Croissant",
    content: "Spesial hari Sabtu dan Minggu untuk semua varian pastry.",
    duration_seconds: 30,
    caption: "Jangan lewatkan promo akhir pekan ini ya gengs! 🥐🥐 #promokopi #pastry",
    hashtags: ["#promokopi", "#pastry", "#weekendpromo"],
    scheduled_at: "2026-11-08T03:00:00.000Z",
    scheduled_date_wib: "2026-11-08",
    scheduled_time_wib: "10:00",
    status: "uploaded",
    status_label: "Sudah Upload",
    video_url: "https://www.tiktok.com/@kedainobnob/video/7438291045678901002",
    video_id: "7438291045678901002",
    can_reschedule: false,
    updated_at: "2026-11-08T03:05:00.000Z",
  },
  {
    id: "sim-cal-3",
    title: "Tutorial Cold Brew Rumahan Gampang Banget",
    content: "Step by step membuat cold brew segar dengan alat sederhana di rumah.",
    duration_seconds: 60,
    caption: "Segar dan praktis! Simak cara bikin cold brew sendiri di rumah. 🧊☕ #coldbrew #tutorialkopi",
    hashtags: ["#coldbrew", "#tutorialkopi", "#homebarista"],
    scheduled_at: "2026-11-13T09:30:00.000Z",
    scheduled_date_wib: "2026-11-13",
    scheduled_time_wib: "16:30",
    status: "uploaded",
    status_label: "Sudah Upload",
    video_url: "https://www.tiktok.com/@kedainobnob/video/7438291045678901003",
    video_id: "7438291045678901003",
    can_reschedule: false,
    updated_at: "2026-11-13T09:35:00.000Z",
  },
  {
    id: "sim-cal-4",
    title: "Kenalan sama Barista NobNob: Kak Rian",
    content: "Profil singkat barista favorit pelanggan dan tips beans kopi.",
    duration_seconds: 40,
    caption: "Yuk kenalan sama barista kita yang selalu senyum ramah menyapa kamu! 👋😊 #baristalife",
    hashtags: ["#baristalife", "#nobnobteam", "#humanofcoffee"],
    scheduled_at: "2026-11-18T05:00:00.000Z",
    scheduled_date_wib: "2026-11-18",
    scheduled_time_wib: "12:00",
    status: "uploaded",
    status_label: "Sudah Upload",
    video_url: "https://www.tiktok.com/@kedainobnob/video/7438291045678901004",
    video_id: "7438291045678901004",
    can_reschedule: false,
    updated_at: "2026-11-18T05:05:00.000Z",
  },
  {
    id: "sim-cal-5",
    title: "Spill Menu Baru Edisi Akhir Tahun",
    content: "Teaser minuman cokelat rempah hangat untuk menyambut musim hujan.",
    duration_seconds: 35,
    caption: "Ada yang baru nih buat nemenin sore kamu pas hujan. Kira-kira apa ya? 🍫🌧️ #menubaru",
    hashtags: ["#menubaru", "#nobnob", "#spillmenu"],
    scheduled_at: "2026-11-23T11:00:00.000Z",
    scheduled_date_wib: "2026-11-23",
    scheduled_time_wib: "18:00",
    status: "scheduled",
    status_label: "Terjadwal",
    video_url: null,
    video_id: null,
    can_reschedule: true,
    updated_at: "2026-11-20T04:00:00.000Z",
  },
  {
    id: "sim-cal-6",
    title: "Tips WFC Nyaman & Produktif di NobNob Cafe",
    content: "Fasilitas colokan lengkap, wifi cepat, dan playlist santai buat nemenin kerja.",
    duration_seconds: 50,
    caption: "Spot WFC paling adem dan produktif di kota kamu! 💻☕ #wfccafe #workfromcafe",
    hashtags: ["#wfccafe", "#workfromcafe", "#tempatnongkrong"],
    scheduled_at: "2026-11-26T06:00:00.000Z",
    scheduled_date_wib: "2026-11-26",
    scheduled_time_wib: "13:00",
    status: "scheduled",
    status_label: "Terjadwal",
    video_url: null,
    video_id: null,
    can_reschedule: true,
    updated_at: "2026-11-21T02:00:00.000Z",
  },
  {
    id: "sim-cal-7",
    title: "Giveaway Voucher Ngopi NobNob 500k",
    content: "Syarat mudah: komen menu favoritmu dan tag 3 teman nongkrong.",
    duration_seconds: 45,
    caption: "Mau ngopi gratis bareng bestie? Ikutan giveaway NobNob sekarang juga! 🎁🎉 #giveawaykopi",
    hashtags: ["#giveawaykopi", "#nobnobgiveaway", "#ngopigratis"],
    scheduled_at: "2026-11-29T12:00:00.000Z",
    scheduled_date_wib: "2026-11-29",
    scheduled_time_wib: "19:00",
    status: "scheduled",
    status_label: "Terjadwal",
    video_url: null,
    video_id: null,
    can_reschedule: true,
    updated_at: "2026-11-22T08:00:00.000Z",
  },
];

export function CalendarWorkspace({ initialMonth, initialTodayWib }) {
  const { queryKeys } = useWorkspace();

  const [activeMonth, setActiveMonth] = useState(initialMonth);
  const [selectedDateWib, setSelectedDateWib] = useState(initialTodayWib);
  const [viewMode, setViewMode] = useState("month");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPost, setSelectedPost] = useState(null);
  const [notice, setNotice] = useState("");
  const [simulationItems, setSimulationItems] = useState(
    HARDCODED_CALENDAR_ITEMS,
  );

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

  const rawCalendarItems = calendarQuery.data?.data?.items;
  const items = useMemo(() => {
    const map = new Map();
    for (const sim of simulationItems) {
      map.set(sim.id, sim);
    }
    if (Array.isArray(rawCalendarItems)) {
      for (const db of rawCalendarItems) {
        map.set(db.id, db);
      }
    }
    return Array.from(map.values());
  }, [simulationItems, rawCalendarItems]);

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

  function handleRescheduled({ id, dateWib, timeWib, title }) {
    if (id?.startsWith("sim-cal-")) {
      setSimulationItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                scheduled_date_wib: dateWib,
                scheduled_time_wib: timeWib,
                scheduled_at: `${dateWib}T${timeWib}:00+07:00`,
              }
            : item,
        ),
      );
    }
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-3.5 py-2">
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
              className={`h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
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
              className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground"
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
              className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm text-danger"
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
