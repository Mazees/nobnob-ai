"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { PostDialog } from "../posts/PostsUi";

export default function DeleteConversation({ conversation, onDelete, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onDelete(conversation.id);
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  }

  return (
    <PostDialog title="Hapus sesi?" busy={busy} onRequestClose={onClose}>
      <form onSubmit={confirm} className="space-y-4">
        <p className="wrap-anywhere text-sm text-muted">
          Sesi <strong className="text-foreground">{conversation.title}</strong> dan seluruh pesannya akan dihapus permanen.
        </p>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy} autoFocus>Batal</Button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-control border border-danger/30 bg-danger-soft px-4 py-2 text-sm font-semibold text-danger hover:bg-danger/10 disabled:opacity-50"
          >
            {busy ? "Menghapus…" : "Hapus sesi"}
          </button>
        </div>
      </form>
    </PostDialog>
  );
}
