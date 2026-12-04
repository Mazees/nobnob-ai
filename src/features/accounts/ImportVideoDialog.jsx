"use client";

import Link from "next/link";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { Button, TextInput } from "@/components/Controls";
import { ErrorMessage, PostDialog } from "@/features/posts/PostsUi";
import { postsRequest } from "@/features/posts/postsApi";
import { invalidatePosts } from "@/features/posts/queryKeys";
import VideoPreview from "./VideoPreview";

export default function ImportVideoDialog({ video, current, reload, onClose, onSaved }) {
  const client = useQueryClient();
  const { user, queryKeys } = useWorkspace();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const refreshRequired = ["TIKTOK_SELECTION_EXPIRED", "VIDEO_ALREADY_LINKED"].includes(error?.code);
  const reconnect = error?.code === "TIKTOK_RECONNECT_REQUIRED";

  function close() {
    if (busy || refreshing) return;
    if ((!title && !content) || window.confirm("Perubahan belum disimpan. Tutup form?")) onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (!current?.selection_token || busy || refreshRequired || reconnect) return;
    setBusy(true);
    setError(null);
    try {
      const result = await postsRequest("/import-tiktok", {
        method: "POST",
        body: { selection_token: current.selection_token, title, content },
      });
      client.setQueryData(queryKeys.post(result.data.id), result);
      onSaved();
      await invalidatePosts(client, user.id);
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  }

  return <PostDialog title="Buat Post dari video" busy={busy || refreshing} onRequestClose={close}>
    <form className="space-y-4" onSubmit={submit}>
      <VideoPreview video={video} />
      <TextInput label="Judul" value={title} maxLength={160} required disabled={busy}
        onChange={event => setTitle(event.target.value)} />
      <label className="grid gap-2 text-sm font-medium">
        Konsep dan Script
        <textarea value={content} maxLength={10000} rows={5} required disabled={busy}
          className="w-full rounded-control border border-border bg-surface px-3 py-2"
          onChange={event => setContent(event.target.value)} />
      </label>
      <ErrorMessage error={error} />
      {current?.linked_post_id &&
        <Link href={`/dashboard/posts/${current.linked_post_id}`} className="text-sm font-semibold text-primary">Buka Post yang sudah tertaut</Link>}
      {(refreshRequired || reconnect || (!current && !refreshing)) && <Button variant="secondary" disabled={busy || refreshing}
        onClick={async () => {
          setRefreshing(true);
          try {
            const result = await reload();
            if (result.isSuccess) {
              const refreshed = result.data.pages.flatMap(page => page.data).find(item => item.id === video.id);
              if (refreshed?.selection_token || refreshed?.linked_post_id) setError(null);
              else setError(new Error("Video ini belum dapat dipilih. Muat ulang daftar atau hubungkan ulang akun TikTok."));
            } else setError(result.error);
          } finally {
            setRefreshing(false);
          }
        }}>{refreshing ? "Memuat…" : "Muat ulang daftar"}</Button>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" disabled={busy || refreshing} onClick={close}>Batal</Button>
        <Button type="submit" disabled={busy || refreshing || refreshRequired || reconnect ||
          !current?.selection_token || !title.trim() || !content.trim()}>
          {busy ? "Menyimpan…" : "Simpan"}
        </Button>
      </div>
    </form>
  </PostDialog>;
}
