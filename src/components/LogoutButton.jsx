"use client";
import { useState } from "react";

export default function LogoutButton({
  className = "rounded-control border border-border px-4 py-3 text-sm",
  children = "Keluar",
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function logout(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Logout gagal. Silakan coba lagi.");
      window.dispatchEvent(new Event("nobnob:logout"));
      try {
        localStorage.setItem("nobnob:session-changed", crypto.randomUUID());
      } catch {
        /* storage may be disabled */
      }
      window.location.replace("/login");
    } catch {
      setError("Logout gagal. Silakan coba lagi.");
      setBusy(false);
    }
  }
  return (
    <form action="/auth/logout" method="post" onSubmit={logout}>
      <button type="submit" disabled={busy} className={className}>
        {busy ? "Keluar…" : children}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
