"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { Card, PostHeader, controlClass } from "@/features/posts/PostsUi";

const tabs = [
  { id: "business", label: "Profil Usaha" },
  { id: "content", label: "Preferensi Konten" },
  { id: "ai", label: "Konfigurasi AI" },
  { id: "access", label: "Akses Pengguna" },
];
const emptyPreferences = {
  audience: "",
  tone: "",
  uniqueness: "",
  guidance: "",
};

function readPreferences(value) {
  if (!value) return emptyPreferences;
  const labels = {
    "Target pelanggan": "audience",
    "Gaya bahasa": "tone",
    "Keunikan usaha": "uniqueness",
    "Arahan atau batasan": "guidance",
  };
  const parsed = { ...emptyPreferences };
  let found = false;
  for (const line of value.split("\n")) {
    const match = line.match(/^(Target pelanggan|Gaya bahasa|Keunikan usaha|Arahan atau batasan):\s*(.*)$/);
    if (!match) continue;
    parsed[labels[match[1]]] = match[2];
    found = true;
  }
  return found ? parsed : { ...emptyPreferences, guidance: value };
}

function writePreferences(value) {
  const normalized = Object.fromEntries(
    Object.entries(value).map(([key, text]) => [key, text.trim()]),
  );
  if (Object.values(normalized).every((text) => !text)) return "";
  return [
    ["Target pelanggan", normalized.audience],
    ["Gaya bahasa", normalized.tone],
    ["Keunikan usaha", normalized.uniqueness],
    ["Arahan atau batasan", normalized.guidance],
  ]
    .filter(([, text]) => text)
    .map(([label, text]) => `${label}: ${text}`)
    .join("\n");
}

function TextField({ label, hint, ...props }) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <input
        className={controlClass}
        {...props}
      />
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

function TextAreaField({ label, hint, compact = false, ...props }) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <textarea
        className={`${controlClass} ${compact ? "min-h-[62px]" : "min-h-28"} resize-y leading-6`}
        {...props}
      />
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export default function SettingsPage() {
  const { user, business } = useWorkspace();
  const [activeTab, setActiveTab] = useState("business");
  const [values, setValues] = useState({
    name: business?.name ?? "",
    description: business?.description ?? "",
    preference: business?.preference ?? "",
    ai_base_url: business?.ai_base_url ?? "",
    ai_model: business?.ai_model ?? "",
  });
  const [preferences, setPreferences] = useState(() =>
    readPreferences(business?.preference ?? ""),
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setNotice(null);
  }

  async function save(event, fields) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          Array.isArray(fields)
            ? Object.fromEntries(fields.map((field) => [field, values[field]]))
            : fields,
        ),
      });
      const result = await response.json();
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      if (!response.ok)
        throw new Error(result.error?.message || "Pengaturan belum tersimpan.");
      setValues((current) => ({
        ...current,
        name: result.data.name ?? "",
        description: result.data.description ?? "",
        preference: result.data.preference ?? "",
        ai_base_url: result.data.ai_base_url ?? "",
        ai_model: result.data.ai_model ?? "",
      }));
      setNotice({ type: "success", text: "Pengaturan berhasil disimpan." });
    } catch (error) {
      setNotice({
        type: "error",
        text: error.message || "Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setSaving(false);
    }
  }

  function savePreferences(event) {
    const preference = writePreferences(preferences);
    if (preference.length > 5000) {
      event.preventDefault();
      setNotice({
        type: "error",
        text: "Gabungan preferensi maksimal 5000 karakter.",
      });
      return;
    }
    return save(event, { preference });
  }

  const tabButton = (tab) => (
    <button
      key={tab.id}
      id={`settings-tab-${tab.id}`}
      type="button"
      role="tab"
      aria-selected={activeTab === tab.id}
      aria-controls={`settings-panel-${tab.id}`}
      onClick={() => {
        setActiveTab(tab.id);
        setNotice(null);
      }}
      className={`min-h-11 rounded-control px-3 text-sm font-bold transition-colors ${activeTab === tab.id ? "bg-sidebar-active text-sidebar-active-foreground" : "text-muted hover:bg-accent"}`}
    >
      {tab.label}
    </button>
  );

  function panel(content) {
    return (
      <section
        key={activeTab}
        id={`settings-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`settings-tab-${activeTab}`}
        className="min-w-0"
      >
        <Card>{content}</Card>
      </section>
    );
  }

  function saveBar() {
    return (
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p
          aria-live="polite"
          className={`text-sm ${notice?.type === "error" ? "text-danger" : "text-success"}`}
        >
          {notice?.text}
        </p>
        <Button type="submit" disabled={saving}>
          {saving ? "Menyimpan…" : "Simpan"}
        </Button>
      </div>
    );
  }

  let content;
  if (activeTab === "business") {
    content = panel(
      <form onSubmit={(event) => save(event, ["name", "description"])}>
        <h2 className="font-primary text-xl font-bold">Profil Usaha</h2>
        <p className="mt-1 text-sm text-muted">
          Informasi ini menjadi konteks asisten.
        </p>
        <div className="mt-6 grid gap-4">
          <TextField
            label="Nama usaha"
            name="name"
            required
            maxLength={160}
            autoComplete="organization"
            value={values.name}
            disabled={saving}
            onChange={(event) => update("name", event.target.value)}
          />
          <TextAreaField
            label="Deskripsi usaha"
            name="description"
            rows={5}
            maxLength={5000}
            value={values.description}
            disabled={saving}
            onChange={(event) => update("description", event.target.value)}
            hint="Tambahkan menu, lokasi, jam buka, dan cara pesan dalam deskripsi."
          />
        </div>
        {saveBar()}
      </form>,
    );
  } else if (activeTab === "content") {
    content = panel(
      <form
        onSubmit={savePreferences}
      >
        <h2 className="font-primary text-xl font-bold">Preferensi Konten</h2>
        <p className="mt-1 text-sm text-muted">
          Atur panduan yang digunakan asisten saat menyusun ide.
        </p>
        <div className="mt-6 grid gap-4">
          <TextAreaField
            label="Target pelanggan"
            name="preference-audience"
            rows={2}
            compact
            maxLength={1200}
            placeholder="Pelanggan sekitar warung dan pencari makan siang."
            value={preferences.audience}
            disabled={saving}
            onChange={(event) => {
              setPreferences((current) => ({
                ...current,
                audience: event.target.value,
              }));
              setNotice(null);
            }}
          />
          <TextField
            label="Gaya bahasa"
            name="preference-tone"
            maxLength={1200}
            placeholder="Hangat, santai, dan jelas."
            value={preferences.tone}
            disabled={saving}
            onChange={(event) => {
              setPreferences((current) => ({
                ...current,
                tone: event.target.value,
              }));
              setNotice(null);
            }}
          />
          <TextAreaField
            label="Keunikan usaha"
            name="preference-uniqueness"
            rows={2}
            compact
            maxLength={1200}
            placeholder="Sajian khas Madura yang dimasak di warung keluarga."
            value={preferences.uniqueness}
            disabled={saving}
            onChange={(event) => {
              setPreferences((current) => ({
                ...current,
                uniqueness: event.target.value,
              }));
              setNotice(null);
            }}
          />
          <TextAreaField
            label="Arahan atau batasan"
            name="preference-guidance"
            rows={3}
            compact
            maxLength={1200}
            placeholder="Gunakan ajakan mampir atau pesan via WhatsApp. Hindari klaim harga dan promo yang belum diberikan."
            value={preferences.guidance}
            disabled={saving}
            onChange={(event) => {
              setPreferences((current) => ({
                ...current,
                guidance: event.target.value,
              }));
              setNotice(null);
            }}
          />
        </div>
        {saveBar()}
      </form>,
    );
  } else if (activeTab === "ai") {
    content = panel(
      <form onSubmit={(event) => save(event, ["ai_base_url", "ai_model"])}>
        <h2 className="font-primary text-xl font-bold">Konfigurasi AI</h2>
        <p className="mt-1 text-sm text-muted">
          Simpan endpoint dan model untuk ruang kerja ini. Integrasi provider AI
          belum aktif.
        </p>
        <div className="mt-6 grid gap-4">
          <TextField
            label="Base URL"
            name="ai_base_url"
            type="url"
            maxLength={500}
            placeholder="https://api.example.com/v1"
            value={values.ai_base_url ?? ""}
            disabled={saving}
            onChange={(event) => update("ai_base_url", event.target.value)}
          />
          <TextField
            label="Model"
            name="ai_model"
            maxLength={160}
            placeholder="Nama model"
            value={values.ai_model ?? ""}
            disabled={saving}
            onChange={(event) => update("ai_model", event.target.value)}
            hint="Kunci API tidak dapat diatur dari halaman ini."
          />
        </div>
        {saveBar()}
      </form>,
    );
  } else {
    content = panel(
      <div>
        <h2 className="font-primary text-xl font-bold">Akses Pengguna</h2>
        <p className="mt-1 text-sm text-muted">
          Akun yang saat ini memiliki akses ke ruang kerja ini.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-control border border-border p-4">
          <div className="min-w-0">
            <p className="break-all text-sm font-semibold">{user.email}</p>
            <p className="mt-1 text-xs text-muted">Akun aktif</p>
          </div>
          <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
            Pemilik ruang kerja
          </span>
        </div>
        <p className="mt-4 text-sm leading-6 text-muted">
          Saat ini satu akun mengelola satu ruang kerja. Undangan anggota tim
          belum tersedia.
        </p>
      </div>,
    );
  }

  return (
    <div className="min-w-0 pb-8">
      <PostHeader
        eyebrow="Kelola akun"
        title="Settings"
        description="Kelola profil usaha, preferensi, AI, dan akses pengguna."
      />
      <div
        role="tablist"
        aria-label="Pengaturan ruang kerja"
        className="mb-4 flex flex-wrap gap-1"
      >
        {tabs.map(tabButton)}
      </div>
      {content}
    </div>
  );
}
