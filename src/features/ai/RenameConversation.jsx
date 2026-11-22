"use client";
import { useEffect, useRef, useState } from "react";
import { Button, TextInput } from "@/components/Controls";
import { renameConversationSchema } from "./aiSchema";

export default function RenameConversation({ conversation, onSave, onClose }) {
  const dialog = useRef(null);
  const [title, setTitle] = useState(conversation.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  async function save(event) {
    event.preventDefault();
    const parsed = renameConversationSchema.safeParse({ title });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave(parsed.data.title);
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="rename-conversation-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-card border border-border bg-surface p-6 text-foreground backdrop:bg-foreground/25"
    >
      <h2
        id="rename-conversation-title"
        className="mb-5 font-primary text-lg font-semibold"
      >
        Ganti judul
      </h2>
      <form onSubmit={save} noValidate className="space-y-4">
        <TextInput
          label="Judul percakapan"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={160}
          disabled={busy}
          autoFocus
          aria-invalid={!!error}
          aria-describedby={error ? "rename-error" : undefined}
        />
        {error && (
          <p id="rename-error" role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan judul"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
