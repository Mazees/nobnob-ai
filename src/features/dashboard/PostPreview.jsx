"use client";

import { SkeletonGroup, SkeletonRows } from "@/components/Skeleton";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { postsRequest } from "@/features/posts/postsApi";
import { formatDuration } from "@/features/posts/postSchema";
import { PostStatus, QueryError, WibDate } from "@/features/posts/PostsUi";

export default function PostPreview({ id, onClose }) {
  const { queryKeys } = useWorkspace();
  const dialogRef = useRef(null);
  const titleId = useId();
  const query = useQuery({
    queryKey: queryKeys.post(id),
    queryFn: ({ signal }) => postsRequest("/" + id, { signal }),
    refetchOnMount: "always",
  });
  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  const post = query.data?.data;
  return (
    <dialog
      ref={dialogRef} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none border-l border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-foreground/35 sm:w-[480px]"
    >
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id={titleId} className="font-primary text-lg font-bold">Pratinjau Post</h2>
          <button type="button" aria-label="Tutup pratinjau" onClick={onClose} className="grid size-10 cursor-pointer place-items-center rounded-control text-xl hover:bg-accent">×</button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
          {query.isPending && <SkeletonGroup label="Memuat pratinjau Post"><SkeletonRows count={3} /></SkeletonGroup>}
          {query.isError && <QueryError error={query.error} retry={() => query.refetch()} />}
          {post && !query.isError && (
            <div className="space-y-6">
              <div><PostStatus post={post} /><h3 className="mt-4 wrap-anywhere font-primary text-xl font-semibold">{post.title}</h3></div>
              <section><h4 className="text-sm font-semibold">Konsep dan script</h4><p className="mt-2 whitespace-pre-wrap wrap-anywhere text-sm leading-7 text-muted">{post.content || "Belum diisi."}</p></section>
              <section><h4 className="text-sm font-semibold">Caption</h4><p className="mt-2 whitespace-pre-wrap wrap-anywhere text-sm leading-7 text-muted">{post.caption || "Belum diisi."}</p></section>
              <dl className="space-y-4 border-t border-border pt-5 text-sm">
                <div><dt className="text-muted">Durasi</dt><dd className="mt-1 font-medium">{formatDuration(post.duration_seconds) || "Belum diisi"}</dd></div>
                <div><dt className="text-muted">Hashtag</dt><dd className="mt-1 wrap-anywhere">{post.hashtags.join(" ") || "Belum diisi"}</dd></div>
                <div><dt className="text-muted">Rencana upload</dt><dd className="mt-1"><WibDate value={post.scheduled_at} /></dd></div>
              </dl>
            </div>
          )}
        </div>
        {post && !query.isError && <footer className="shrink-0 border-t border-border px-5 py-4"><Link href={`/dashboard/posts/${id}`} className="block rounded-control bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground hover:bg-primary-hover">Kelola Post</Link></footer>}
      </div>
    </dialog>
  );
}
