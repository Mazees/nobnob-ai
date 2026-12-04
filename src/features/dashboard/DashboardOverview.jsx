"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { Button } from "@/components/Controls";
import { PostForm } from "@/features/posts/PostForm";
import { Card, PostDialog, PostHeader, PostStatus, QueryError, WibDate } from "@/features/posts/PostsUi";
import { dashboardRequest } from "./dashboardApi";
import PostPreview from "./PostPreview";
import PerformanceSummary from "./PerformanceSummary";
import { analyticsQueryOptions } from "@/utils/analytics/analyticsApi";

const metrics = [
  { key: "all", field: "total", label: "Semua Post", tone: "bg-sky-soft" },
  { key: "draft", field: "draft", label: "Draft", tone: "bg-sidebar" },
  { key: "scheduled", field: "scheduled", label: "Terjadwal", tone: "bg-warning-soft" },
  { key: "uploaded", field: "uploaded", label: "Sudah Upload", tone: "bg-success-soft" },
];
const shortDate = date => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" }).format(new Date(date + "T00:00:00+07:00"));

function ActivityChart({ activity, chosen, onSelect }) {
  const selected = activity.find(day => day.date === chosen) || activity.at(-1);
  const max = Math.max(1, ...activity.map(day => day.total));
  const total = activity.reduce((sum, day) => sum + day.total, 0);
  return (
    <>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="font-primary text-3xl font-bold">{total}</p><p className="mt-1 text-xs text-muted">Post dibuat dalam periode ini</p></div>
        <p className="text-xs text-muted">{shortDate(activity[0].date)} – {shortDate(activity.at(-1).date)} · WIB</p>
      </div>
      <div className="mt-6 overflow-x-auto pb-2" aria-label="Grafik aktivitas pembuatan Post">
        <div className={`flex h-48 items-end gap-2 ${activity.length > 7 ? "min-w-[600px]" : ""}`}>
          {activity.map((day, index) => (
            <button
              key={day.date}
              type="button"
              aria-label={`${shortDate(day.date)}: ${day.total} Post dibuat`}
              aria-pressed={selected.date === day.date}
              onClick={() => onSelect(day.date)}
              className="group flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-2 rounded-control px-0.5 pt-3 focus-visible:outline-offset-0"
            >
              <span className="text-[10px] font-medium text-muted">{day.total || "·"}</span>
              <span className={`block w-full max-w-9 rounded-t-md transition-colors motion-reduce:transition-none ${selected.date === day.date ? "bg-primary" : "bg-primary/35 group-hover:bg-primary/65"}`} style={{ height: day.total ? `${Math.max(4, day.total / max * 65)}%` : "3px" }} />
              <span className={`h-7 text-center text-[9px] text-muted ${activity.length > 7 && index % 5 !== 0 && index !== activity.length - 1 ? "invisible" : ""}`}>{shortDate(day.date)}</span>
            </button>
          ))}
        </div>
      </div>
      <div role="status" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-control bg-background px-3 py-3 text-xs">
        <strong>{shortDate(selected.date)}</strong>
        <span>{selected.total} Post</span>
        <span className="text-muted">{selected.draft} Draft · {selected.scheduled} Terjadwal · {selected.uploaded} Sudah Upload</span>
      </div>
      {!total && <p className="mt-3 text-sm text-muted">Belum ada Post dibuat pada periode ini.</p>}
    </>
  );
}

function ActivityPosts({ result, loading, onPreview, onPage, onClose }) {
  return (
    <section aria-label="Post pada tanggal terpilih" aria-busy={loading} className="mt-4 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Konten pada {shortDate(result.date)}</h3>
        <button type="button" onClick={onClose} className="cursor-pointer py-2 text-xs text-primary">Tutup daftar</button>
      </div>
      {loading ? <p role="status" className="py-6 text-sm text-muted">Memuat konten…</p> : result.items.length ? (
        <>
          <ul className="mt-2 divide-y divide-border">
            {result.items.map(post => <li key={post.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <button type="button" onClick={() => onPreview(post.id)} className="min-w-0 cursor-pointer wrap-anywhere text-left text-sm font-medium hover:text-primary">{post.title}</button>
              <PostStatus post={post} />
            </li>)}
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>{result.total} Post · Halaman {result.page} dari {result.totalPages}</span>
            {result.totalPages > 1 && <div className="flex gap-2">
              <Button variant="secondary" disabled={result.page <= 1} onClick={() => onPage(result.page - 1)}>Sebelumnya</Button>
              <Button variant="secondary" disabled={result.page >= result.totalPages} onClick={() => onPage(result.page + 1)}>Berikutnya</Button>
            </div>}
          </div>
        </>
      ) : <p className="py-6 text-sm text-muted">Tidak ada Post dibuat pada tanggal ini.</p>}
    </section>
  );
}

function ScheduleList({ posts, overdue, onPreview }) {
  return posts.length ? (
    <ul className="mt-4 divide-y divide-border">
      {posts.map(post => (
        <li key={post.id} className="py-3 first:pt-0 last:pb-0">
          <button type="button" onClick={() => onPreview(post.id)} className="block w-full cursor-pointer wrap-anywhere text-left text-sm font-semibold hover:text-primary">{post.title}</button>
          <div className="mt-1 text-xs text-muted"><WibDate value={post.scheduled_at} /></div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className={`text-[10px] ${overdue ? "text-warning" : "text-muted"}`}>{overdue ? "Jadwal terlewat" : "Unggah manual melalui TikTok"}</span>
            <Link href={`/dashboard/posts/${post.id}/edit`} className="py-1 text-xs font-semibold text-primary">Edit</Link>
          </div>
        </li>
      ))}
    </ul>
  ) : <p className="py-10 text-center text-sm text-muted">{overdue ? "Tidak ada jadwal terlewat." : "Belum ada jadwal mendatang."}</p>;
}

export default function DashboardOverview() {
  const { business, queryKeys } = useWorkspace();
  const [preset, setPreset] = useState("7d");
  const [status, setStatus] = useState("all");
  const [scheduleTab, setScheduleTab] = useState("upcoming");
  const [agendaRange, setAgendaRange] = useState("all");
  const [chosen, setChosen] = useState(null);
  const [activityPage, setActivityPage] = useState(1);
  const [previewId, setPreviewId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const params = { preset, status, agenda_range: agendaRange, activity_page: activityPage, ...(chosen && { date: chosen }) };
  const query = useQuery({
    queryKey: queryKeys.dashboardOverview(params),
    queryFn: ({ signal }) => dashboardRequest(params, signal),
    refetchOnMount: "always",
    placeholderData: previous => previous,
  });
  const performanceQuery = useQuery(analyticsQueryOptions(queryKeys, { period: preset }));
  const data = query.data?.data;
  function closeForm() {
    if (!busy && (!dirty || window.confirm("Perubahan belum disimpan. Tutup form?"))) {
      setCreating(false);
      setDirty(false);
    }
  }
  return (
    <>
      <PostHeader title="Dashboard" description={`Ringkasan aktivitas konten ${business.name}.`}>
        <Button variant="secondary" disabled={query.isFetching || performanceQuery.isFetching} onClick={() => { void query.refetch(); void performanceQuery.refetch(); }}>
          {query.isFetching || performanceQuery.isFetching ? "Memuat…" : "Muat Ulang"}
        </Button>
        <Button onClick={() => { setDirty(false); setNotice(""); setCreating(true); }}>+ Buat Post</Button>
      </PostHeader>
      {notice && <p role="status" className="mb-4 rounded-control bg-success-soft p-3 text-sm text-success">{notice}</p>}
      {query.isError && <div className="mb-4"><QueryError error={query.error} retry={() => query.refetch()} />{data && <p className="mt-2 text-xs text-muted">Menampilkan ringkasan terakhir yang berhasil dimuat.</p>}</div>}
      {!data && !query.isError && (
        <div role="status" aria-label="Memuat Dashboard" className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(metric => <div key={metric.key} className={`h-32 animate-pulse rounded-card motion-reduce:animate-none ${metric.tone}`} />)}</div>
          <div className="h-80 animate-pulse rounded-card bg-surface motion-reduce:animate-none" />
          <span className="sr-only">Memuat ringkasan konten…</span>
        </div>
      )}
      {data && (
        <div className="space-y-5">
          <section aria-label="Ringkasan seluruh Post" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {metrics.map(metric => (
              <button
                key={metric.key} type="button" aria-label={`Tampilkan ${metric.label}`} aria-pressed={status === metric.key}
                onClick={() => setStatus(metric.key)}
                className={`cursor-pointer rounded-card border p-4 text-left transition-colors sm:p-5 ${metric.tone} ${status === metric.key ? "border-primary ring-1 ring-primary/25" : "border-transparent hover:border-primary/30"}`}
              >
                <span className="text-xs font-medium text-foreground/80">{metric.label}</span>
                <span className="mt-3 block font-primary text-3xl font-bold">{data.counts[metric.field].toLocaleString("id-ID")}</span>
                <span className="mt-2 block text-[10px] text-muted">{metric.key === "all" ? "Seluruh catatan konten" : "Lihat pada Post terbaru"}</span>
              </button>
            ))}
          </section>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="font-semibold">Aktivitas konten</h2><p className="mt-1 text-xs text-muted">Berdasarkan tanggal Post dibuat.</p></div>
                <div role="group" aria-label="Periode aktivitas" className="flex rounded-control bg-background p-1">
                  {[["7d", "7 hari"], ["30d", "30 hari"]].map(([value, label]) => <button key={value} type="button" aria-pressed={preset === value} onClick={() => { setPreset(value); setChosen(null); setActivityPage(1); }} className="cursor-pointer rounded-md px-3 py-2 text-xs text-muted aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-primary aria-pressed:shadow-xs">{label}</button>)}
                </div>
              </div>
              <ActivityChart activity={data.activity} chosen={chosen} onSelect={date => { setChosen(date); setActivityPage(1); }} />
              {chosen && <ActivityPosts result={data.activityPosts} loading={query.isPlaceholderData} onPreview={setPreviewId} onPage={setActivityPage} onClose={() => { setChosen(null); setActivityPage(1); }} />}
            </Card>
            <Card className="self-start">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h2 className="font-semibold">Agenda konten</h2><p className="mt-1 text-xs text-muted">{data.agenda[scheduleTab]} jadwal · WIB</p></div>
                {data.agenda.overdue > 0 && <span className="rounded-full bg-warning-soft px-2.5 py-1 text-[10px] font-medium text-warning">{data.agenda.overdue} terlewat</span>}
              </div>
              <div role="group" aria-label="Jenis agenda" className="mt-4 flex gap-1 rounded-control bg-background p-1">
                {[["upcoming", "Mendatang"], ["overdue", "Terlewat"]].map(([value, label]) => <button key={value} type="button" aria-pressed={scheduleTab === value} onClick={() => setScheduleTab(value)} className="flex-1 cursor-pointer rounded-md px-3 py-2 text-xs text-muted aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-primary">{label}</button>)}
              </div>
              <label className="mt-4 grid gap-2 text-xs font-medium">
                Rentang jadwal
                <select aria-label="Rentang jadwal" value={agendaRange} onChange={event => setAgendaRange(event.target.value)} className="min-h-10 rounded-control border border-border bg-surface px-3 py-2 text-sm">
                  <option value="today">Hari Ini</option>
                  <option value="7d">{scheduleTab === "overdue" ? "7 Hari Terakhir" : "7 Hari Mendatang"}</option>
                  <option value="all">Semua Jadwal</option>
                </select>
              </label>
              {query.isPlaceholderData ? <p role="status" className="py-6 text-sm text-muted">Memuat agenda…</p> : <ScheduleList posts={data[scheduleTab]} overdue={scheduleTab === "overdue"} onPreview={setPreviewId} />}
              {data.agenda[scheduleTab] > 5 && !query.isPlaceholderData && <p className="mt-4 text-xs text-muted">Menampilkan 5 dari {data.agenda[scheduleTab]} jadwal.</p>}
            </Card>
          </div>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="font-semibold">Post terbaru</h2><p className="mt-1 text-xs text-muted">Enam pembaruan terbaru · {metrics.find(metric => metric.key === status).label}</p></div>
              <Link href="/dashboard/posts" className="py-2 text-xs font-semibold text-primary">Lihat semua Post →</Link>
            </div>
            {query.isPlaceholderData ? <p role="status" className="py-8 text-sm text-muted">Memuat Post…</p> : data.recent.length ? (
              <ul className="mt-4 divide-y divide-border">
                {data.recent.map(post => <li key={post.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                  <div className="col-span-2 min-w-0 sm:col-span-1">
                    <button type="button" onClick={() => setPreviewId(post.id)} className="block w-full cursor-pointer wrap-anywhere text-left text-sm font-semibold hover:text-primary">{post.title}</button>
                    <p className="mt-1 text-[10px] text-muted">Diperbarui <WibDate value={post.updated_at} /></p>
                  </div>
                  <PostStatus post={post} />
                  <button type="button" onClick={() => setPreviewId(post.id)} aria-label={`Pratinjau ${post.title}`} className="cursor-pointer py-2 text-xs font-semibold text-primary">Pratinjau →</button>
                </li>)}
              </ul>
            ) : <div className="py-10 text-center"><p className="text-sm font-medium">{data.counts.total ? "Belum ada Post dengan status ini." : "Belum ada Post."}</p><p className="mt-2 text-xs text-muted">{data.counts.total ? "Pilih kartu status lain untuk melihat catatan." : "Buat Post pertama untuk mulai menyusun konten."}</p></div>}
          </Card>

          <PerformanceSummary query={performanceQuery} period={preset} onPreview={setPreviewId} />

          <p className="text-right text-[10px] text-muted">Terakhir dimuat <WibDate value={query.data.meta.fetched_at} /></p>
        </div>
      )}
      {previewId && <PostPreview key={previewId} id={previewId} onClose={() => setPreviewId(null)} />}
      {creating && (
        <PostDialog title="Buat Post" wide busy={busy} onRequestClose={closeForm}>
          <PostForm onCancel={closeForm} onDirtyChange={setDirty} onBusyChange={setBusy} onSaved={() => { setCreating(false); setDirty(false); setNotice("Post berhasil disimpan."); }} />
        </PostDialog>
      )}
    </>
  );
}
