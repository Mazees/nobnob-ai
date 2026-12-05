"use client";

import { SkeletonGroup, SkeletonRows } from "@/components/Skeleton";

import Link from "next/link";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { Button } from "@/components/Controls";
import VideoPreview from "@/features/accounts/VideoPreview";
import { accountVideoRows, useAccountVideos } from "@/features/accounts/useAccountVideos";
import { ErrorMessage } from "./PostsUi";
import { postsRequest } from "./postsApi";
import { invalidatePosts } from "./queryKeys";

export default function LinkVideoForm({ post, onSaved, onCancel, onBusyChange, onDirtyChange }) {
  const client = useQueryClient();
  const { user, queryKeys } = useWorkspace();
  const videos = useAccountVideos({ picker: true });
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const rows = accountVideoRows(videos.data).filter(video => video.selection_token);
  const selected = rows.find(video => video.id === selectedId);
  const connectionRequired = [videos.error?.code, error?.code]
    .some(code => ["TIKTOK_RECONNECT_REQUIRED", "TIKTOK_CONNECTION_CHANGED"].includes(code));
  const stopped = videos.data?.pages.at(-1)?.meta.has_more && !videos.hasNextPage;
  const refreshSelection = ["TIKTOK_SELECTION_EXPIRED", "VIDEO_ALREADY_LINKED"].includes(error?.code);

  async function submit(event) {
    event.preventDefault();
    if (!selected || busy || connectionRequired || refreshSelection) return;
    setError(null);
    setBusy(true);
    onBusyChange(true);
    try {
      const result = await postsRequest(`/${post.id}/link-video`, {
        method: "POST",
        body: { selection_token: selected.selection_token, updated_at: post.updated_at },
      });
      client.setQueryData(queryKeys.post(post.id), result);
      onSaved();
      await invalidatePosts(client, user.id);
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }

  return <form onSubmit={submit} className="space-y-4">
    {videos.isPending && <SkeletonGroup label="Memuat video"><SkeletonRows count={3} kind="video" /></SkeletonGroup>}
    {videos.isSuccess && !rows.length && !videos.hasNextPage && !stopped &&
      <p className="text-sm text-muted">Tidak ada video yang bisa ditautkan.</p>}
    <fieldset disabled={busy || connectionRequired} className="space-y-2">
      <legend className="sr-only">Video TikTok yang belum tertaut</legend>
      {rows.map(video => <label key={video.id}
        className="flex cursor-pointer items-center gap-3 rounded-control border border-border bg-surface p-3 has-checked:border-primary has-checked:bg-accent">
        <input type="radio" name="tiktok-video" checked={video.id === selectedId} className="size-4 shrink-0 accent-primary"
          onChange={() => { setSelectedId(video.id); setError(null); onDirtyChange(true); }} />
        <VideoPreview video={video} />
      </label>)}
    </fieldset>
    {stopped && <p role="alert" className="text-sm text-warning">Daftar video belum bisa dimuat sampai selesai.</p>}
    <ErrorMessage error={videos.error ?? error} />
    {connectionRequired ?
      <Link href="/dashboard/accounts" className="inline-block text-sm font-semibold text-primary">Buka Accounts</Link> :
      <div className="flex flex-wrap gap-2">
        {videos.hasNextPage && <Button variant="secondary" disabled={busy || videos.isFetching}
          onClick={() => { void videos.fetchNextPage(); }}>
          {videos.isFetchingNextPage ? "Memuat…" : "Muat lainnya"}
        </Button>}
        {(refreshSelection || stopped || (videos.isError && !videos.hasNextPage)) &&
          <Button variant="secondary" disabled={busy || videos.isFetching} onClick={async () => {
            const result = await videos.refetch();
            if (result.isSuccess) setError(null);
          }}>Muat ulang daftar</Button>}
      </div>}
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="secondary" disabled={busy} onClick={onCancel}>Batal</Button>
      <Button type="submit" disabled={busy || !selected || connectionRequired || refreshSelection || videos.isFetching}>
        {busy ? "Menyimpan…" : "Konfirmasi Sudah Upload"}
      </Button>
    </div>
  </form>;
}
