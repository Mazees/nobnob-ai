"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button, StatusBadge } from "@/components/Controls";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { postsRequest } from "@/features/posts/postsApi";
import { invalidatePosts } from "@/features/posts/queryKeys";
import {
  buildWibIsoTimestamp,
  formatYmdLabelId,
  isValidHm,
  isValidYmd,
} from "@/utils/time/wib";

function formatDuration(seconds) {
  if (typeof seconds !== "number" || seconds <= 0) return null;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

export function CalendarPostDialog({ post, onClose, onRescheduled }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const queryClient = useQueryClient();
  const { user, queryKeys } = useWorkspace();

  const [dateWib, setDateWib] = useState(post.scheduled_date_wib);
  const [timeWib, setTimeWib] = useState(post.scheduled_time_wib);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const rescheduleMutation = useMutation({
    mutationFn: async ({ nextScheduledAt }) => {
      const result = await postsRequest(`/${encodeURIComponent(post.id)}`, {
        method: "PATCH",
        body: {
          scheduled_at: nextScheduledAt,
          ...(post.updated_at ? { updated_at: post.updated_at } : {}),
        },
      });
      queryClient.setQueryData(queryKeys.post(post.id), result);
      await invalidatePosts(queryClient, user.id);
      return result;
    },
    onError: (error) => {
      const fieldError =
        error?.fields?.scheduled_at || error?.fields?.form || null;
      setErrorMessage(
        fieldError ||
          error?.message ||
          "Gagal menyimpan perubahan jadwal. Isian Anda tetap dipertahankan.",
      );
      if (error?.status === 409) {
        void invalidatePosts(queryClient, user.id);
      }
    },
  });

  const submitting = rescheduleMutation.isPending;
  const durationText = formatDuration(post.duration_seconds);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage(null);

    if (!isValidYmd(dateWib) || !isValidHm(timeWib)) {
      setErrorMessage("Masukkan tanggal dan jam WIB yang valid.");
      return;
    }

    const nextScheduledAt = buildWibIsoTimestamp(dateWib, timeWib);

    try {
      await rescheduleMutation.mutateAsync({ nextScheduledAt });
      onRescheduled({ dateWib, timeWib, title: post.title });
    } catch {
      /* handled in mutation onError; keep user inputs intact */
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (submitting) event.preventDefault();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          dialogRef.current?.close();
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-foreground/45"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={post.status} />
            {durationText && (
              <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-muted">
                Durasi {durationText}
              </span>
            )}
          </div>
          <h2
            id={titleId}
            className="mt-2 font-primary text-xl font-bold wrap-break-word"
          >
            {post.title}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Jadwal saat ini:{" "}
            <strong className="text-foreground">
              {formatYmdLabelId(post.scheduled_date_wib)},{" "}
              {post.scheduled_time_wib} WIB
            </strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          disabled={submitting}
          aria-label="Tutup detail Post"
          className="grid size-9 shrink-0 place-items-center rounded-control border border-border text-muted hover:bg-accent hover:text-foreground disabled:opacity-50"
        >
          ✕
        </button>
      </div>

      {(post.content ||
        post.caption ||
        post.hashtags?.length > 0 ||
        post.video_url) && (
        <div className="mt-4 grid gap-2 rounded-control border border-border bg-background p-3.5 text-sm">
          {post.content && (
            <div>
              <p className="text-xs font-semibold text-muted">
                Konsep &amp; Script
              </p>
              <p className="mt-0.5 whitespace-pre-wrap text-foreground">
                {post.content}
              </p>
            </div>
          )}
          {post.caption && (
            <div>
              <p className="text-xs font-semibold text-muted">Caption</p>
              <p className="mt-0.5 whitespace-pre-wrap text-foreground">
                {post.caption}
              </p>
            </div>
          )}
          {post.hashtags?.length > 0 && (
            <p className="text-xs text-primary">{post.hashtags.join(" ")}</p>
          )}
          {post.video_url && (
            <div>
              <p className="text-xs font-semibold text-muted">
                Video TikTok Tertaut
              </p>
              <a
                href={post.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 inline-block text-xs font-medium text-primary underline break-all"
              >
                {post.video_url}
              </a>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Link
          href={`/dashboard/posts/${encodeURIComponent(post.id)}`}
          className="text-sm font-semibold text-primary underline underline-offset-2 hover:text-primary-hover"
        >
          Buka detail di Posts
        </Link>
        <Link
          href={`/dashboard/posts/${encodeURIComponent(post.id)}/edit`}
          className="text-xs font-semibold text-muted underline underline-offset-2 hover:text-foreground"
        >
          Ubah lengkap di Posts
        </Link>
      </div>

      {post.can_reschedule ? (
        <form
          onSubmit={handleSubmit}
          className="mt-4 grid gap-3 border-t border-border pt-4"
        >
          <p className="text-sm font-semibold text-foreground">
            Ubah Jadwal (WIB / Asia/Jakarta)
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium text-muted">
              Tanggal (WIB)
              <input
                type="date"
                required
                disabled={submitting}
                value={dateWib}
                onChange={(event) => setDateWib(event.target.value)}
                className="w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-foreground disabled:opacity-60"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-muted">
              Jam (WIB)
              <input
                type="time"
                required
                disabled={submitting}
                value={timeWib}
                onChange={(event) => setTimeWib(event.target.value)}
                className="w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-foreground disabled:opacity-60"
              />
            </label>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-coral-soft px-3 py-2 text-xs font-medium text-danger"
            >
              {errorMessage}
            </p>
          )}

          <div className="mt-1 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => dialogRef.current?.close()}
            >
              Tutup
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan…" : "Simpan Jadwal"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 grid gap-3 border-t border-border pt-4">
          <p className="rounded-control bg-background px-3 py-2.5 text-xs text-muted">
            Post berstatus <strong>Sudah Upload</strong> tidak dijadwal ulang
            dari Calendar.
          </p>
          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => dialogRef.current?.close()}
            >
              Tutup
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}
