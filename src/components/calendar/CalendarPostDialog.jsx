"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { StatusBadge } from "@/components/Controls";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { postsRequest } from "@/features/posts/postsApi";
import { invalidatePosts } from "@/features/posts/queryKeys";
import {
  buildWibIsoTimestamp,
  formatYmdLabelId,
  isValidHm,
  isValidYmd,
} from "@/utils/time/wib";

const FIELD_CLASS =
  "min-h-11 w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors focus:border-primary disabled:opacity-60 sm:min-h-10";

const SECONDARY_BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-control border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent disabled:opacity-50 sm:min-h-10";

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

function ClockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function PreviewField({ label, children }) {
  return (
    <div>
      <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
        {label}
      </p>
      <div className="mt-1 text-sm text-foreground">{children}</div>
    </div>
  );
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
      if (post.id?.startsWith("sim-cal-")) {
        return { ok: true, data: { ...post, scheduled_at: nextScheduledAt } };
      }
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
  const unchanged =
    dateWib === post.scheduled_date_wib && timeWib === post.scheduled_time_wib;
  const hasPreview = Boolean(
    post.content ||
      post.caption ||
      post.hashtags?.length > 0 ||
      post.video_url,
  );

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
      onRescheduled({ id: post.id, dateWib, timeWib, title: post.title });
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
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-card border border-border bg-surface p-0 text-foreground backdrop:bg-foreground/45 backdrop:backdrop-blur-[2px]"
    >
      <header className="border-b border-sidebar-border bg-sidebar px-5 pt-5 pb-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={post.status} />
            {durationText && (
              <span className="rounded-full border border-sidebar-border bg-sidebar-surface px-2.5 py-0.5 text-xs font-medium text-sidebar-foreground">
                Durasi {durationText}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={submitting}
            aria-label="Tutup detail Post"
            className="-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-control text-sidebar-foreground transition-colors hover:bg-sidebar-active hover:text-sidebar-active-foreground disabled:opacity-50 sm:size-9"
          >
            ✕
          </button>
        </div>

        <h2
          id={titleId}
          className="mt-2 font-primary text-xl font-bold wrap-break-word sm:text-2xl"
        >
          {post.title}
        </h2>

        <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-surface px-3 py-1.5 text-sm font-semibold text-sidebar-active-foreground">
          <ClockIcon />
          <span className="min-w-0 wrap-break-word">
            {formatYmdLabelId(post.scheduled_date_wib)} ·{" "}
            {post.scheduled_time_wib} WIB
          </span>
        </p>
      </header>

      <div className="grid gap-4 px-5 py-5 sm:px-6">
        {hasPreview && (
          <div className="grid gap-3 rounded-control border border-border bg-background p-4">
            {post.content && (
              <PreviewField label="Konsep & Script">
                <p className="whitespace-pre-wrap">{post.content}</p>
              </PreviewField>
            )}
            {post.caption && (
              <PreviewField label="Caption">
                <p className="whitespace-pre-wrap">{post.caption}</p>
              </PreviewField>
            )}
            {post.hashtags?.length > 0 && (
              <PreviewField label="Hashtag">
                <p className="flex flex-wrap gap-1.5">
                  {post.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </p>
              </PreviewField>
            )}
            {post.video_url && (
              <PreviewField label="Video TikTok Tertaut">
                <a
                  href={post.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-primary underline underline-offset-2 break-all hover:text-primary-hover"
                >
                  {post.video_url}
                </a>
              </PreviewField>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/posts/${encodeURIComponent(post.id)}`}
            className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover sm:min-h-10"
          >
            Buka detail di Posts
          </Link>
          <Link
            href={`/dashboard/posts/${encodeURIComponent(post.id)}/edit`}
            className={SECONDARY_BUTTON}
          >
            Ubah lengkap di Posts
          </Link>
        </div>

        {post.can_reschedule ? (
          <form
            onSubmit={handleSubmit}
            aria-busy={submitting}
            className="grid gap-3 rounded-control border border-border bg-surface p-4"
          >
            <div>
              <p className="text-sm font-bold text-foreground">
                Ubah Jadwal (WIB / Asia/Jakarta)
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Perubahan langsung terlihat di Calendar dan Posts.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-muted">
                Tanggal (WIB)
                <input
                  type="date"
                  required
                  disabled={submitting}
                  value={dateWib}
                  onChange={(event) => setDateWib(event.target.value)}
                  className={FIELD_CLASS}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-muted">
                Jam (WIB)
                <input
                  type="time"
                  required
                  disabled={submitting}
                  value={timeWib}
                  onChange={(event) => setTimeWib(event.target.value)}
                  className={FIELD_CLASS}
                />
              </label>
            </div>

            {submitting && (
              <p
                role="status"
                aria-live="polite"
                className="rounded-control bg-sky-soft px-3 py-2 text-xs font-medium text-foreground"
              >
                Menyimpan jadwal baru ke server…
              </p>
            )}

            {errorMessage && (
              <p
                role="alert"
                className="rounded-control border border-danger/30 bg-coral-soft px-3 py-2 text-xs font-medium text-danger"
              >
                {errorMessage}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => dialogRef.current?.close()}
                className={SECONDARY_BUTTON}
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={submitting || unchanged}
                className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50 sm:min-h-10"
              >
                {submitting ? "Menyimpan…" : "Simpan Jadwal"}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid gap-3">
            <p className="rounded-control border border-border bg-background px-3 py-2.5 text-xs text-muted">
              Post berstatus <strong>Sudah Upload</strong> tidak dijadwal ulang
              dari Calendar.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className={SECONDARY_BUTTON}
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
