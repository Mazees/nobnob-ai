"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const categories = {
  privacy: [
    { label: "Tentang", ids: ["pengelola", "perubahan"] },
    {
      label: "Data",
      ids: ["data", "tujuan", "kerahasiaan", "cookie", "penyimpanan"],
    },
    { label: "Layanan", ids: ["tiktok", "ai", "penyedia"] },
    { label: "Hak Anda", ids: ["permintaan", "kontak"] },
  ],
  terms: [
    {
      label: "Layanan",
      ids: ["pengelola", "pihak-ketiga", "ai-prediksi", "ketersediaan"],
    },
    { label: "Penggunaan", ids: ["akses", "konten", "larangan"] },
    { label: "Ketentuan", ids: ["penghentian", "perubahan"] },
    { label: "Kontak", ids: ["kontak"] },
  ],
};

export default function LegalNavigation({
  current,
  sections,
  language = "id",
}) {
  const [open, setOpen] = useState(null);
  const buttons = useRef([]);
  const drawer = useRef(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const en = language === "en";
  const englishLabels = {
    Tentang: "Overview",
    Data: "Data",
    Layanan: "Services",
    "Hak Anda": "Your rights",
    Penggunaan: "Usage",
    Ketentuan: "Terms",
    Kontak: "Contact",
  };
  const groups = categories[current].map((group) => ({
    ...group,
    label: en ? englishLabels[group.label] : group.label,
  }));
  const selected = groups[open];

  useEffect(() => {
    if (open === null) return;
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        buttons.current[open]?.focus();
        setOpen(null);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    function resize() {
      if (desktop.matches) drawer.current?.close();
      else setOpen(null);
    }
    desktop.addEventListener("change", resize);
    return () => desktop.removeEventListener("change", resize);
  }, []);

  function navigate(event, id) {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    setOpen(null);
    drawer.current?.close();
    window.history.replaceState(window.history.state, "", `#${id}`);
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }

  return (
    <>
      {selected && (
        <button
          type="button"
          aria-label={en ? "Close navigation menu" : "Tutup menu navigasi"}
          onClick={() => setOpen(null)}
          className="fixed inset-0 z-20 cursor-default bg-foreground/5 backdrop-blur-sm"
        />
      )}
      <header
        className="sticky top-0 z-30 border-b border-border bg-surface"
        onMouseLeave={() => setOpen(null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 sm:px-8">
          <Link
            href="/"
            aria-label={en ? "NobNob — home" : "NobNob — halaman utama"}
            className="py-4 font-primary text-xl font-bold tracking-tight"
          >
            Nob<span className="text-primary">Nob</span>
          </Link>
          <nav
            aria-label={en ? "Document topics" : "Rubrik dokumen"}
            className="hidden lg:flex lg:gap-3"
          >
            {groups.map((group, index) => (
              <button
                key={group.label}
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                type="button"
                aria-expanded={open === index}
                aria-controls="legal-section-links"
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setOpen(index);
                }}
                onClick={() => setOpen(open === index ? null : index)}
                className="min-h-11 cursor-pointer border-b-2 border-transparent px-1 text-[11px] font-medium text-muted hover:text-primary aria-expanded:border-primary aria-expanded:text-primary sm:px-3 sm:text-xs"
              >
                {group.label}
              </button>
            ))}
          </nav>
          <nav
            aria-label={en ? "Legal pages" : "Halaman legal"}
            className="hidden gap-5 text-xs lg:flex"
          >
            <Link
              href="/terms"
              aria-label={en ? "Terms of Service" : "Syarat & Ketentuan"}
              aria-current={current === "terms" ? "page" : undefined}
              className="py-4 hover:text-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary"
            >
              <span className="sm:hidden">{en ? "Terms" : "Ketentuan"}</span>
              <span className="hidden sm:inline">
                {en ? "Terms of Service" : "Syarat & Ketentuan"}
              </span>
            </Link>
            <Link
              href="/privacy"
              aria-label={en ? "Privacy Policy" : "Kebijakan Privasi"}
              aria-current={current === "privacy" ? "page" : undefined}
              className="py-4 hover:text-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary"
            >
              <span className="sm:hidden">{en ? "Privacy" : "Privasi"}</span>
              <span className="hidden sm:inline">
                {en ? "Privacy Policy" : "Kebijakan Privasi"}
              </span>
            </Link>
          </nav>
          <button
            type="button"
            aria-label={en ? "Open contents" : "Buka daftar isi"}
            aria-controls="legal-mobile-navigation"
            aria-expanded={drawerOpen}
            onClick={() => {
              drawer.current.showModal();
              setDrawerOpen(true);
            }}
            className="grid size-11 cursor-pointer place-items-center rounded-control hover:bg-accent lg:hidden"
          >
            <svg
              aria-hidden="true"
              className="size-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
        <div
          id="legal-section-links"
          hidden={!selected}
          className={`absolute inset-x-4 top-full mx-auto rounded-b-card border border-t-0 border-border bg-surface shadow-sm ${selected?.ids.length === 1 ? "max-w-md" : "max-w-3xl"}`}
        >
          {selected && (
            <div className="p-4 sm:p-5">
              <p className="mb-2 px-3 text-xs text-muted">{selected.label}</p>
              <nav
                aria-label={`${en ? "Sections:" : "Bagian"} ${selected.label}`}
              >
                <ul
                  className={`grid gap-x-4 gap-y-1 ${selected.ids.length > 1 ? "sm:grid-cols-2" : ""}`}
                >
                  {selected.ids
                    .map((id) => sections.find((section) => section.id === id))
                    .filter(Boolean)
                    .map((section) => (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          onClick={(event) => navigate(event, section.id)}
                          className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-control px-3 py-2 text-sm font-medium leading-6 transition-colors hover:bg-accent hover:text-primary"
                        >
                          <span>{section.title}</span>
                          <svg
                            aria-hidden="true"
                            className="size-4 shrink-0 text-muted"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M5 12h14m-5-5 5 5-5 5" />
                          </svg>
                        </a>
                      </li>
                    ))}
                </ul>
              </nav>
            </div>
          )}
        </div>
      </header>
      <dialog
        ref={drawer}
        id="legal-mobile-navigation"
        aria-label={en ? "Document contents" : "Daftar isi dokumen"}
        onClose={() => setDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current.close();
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(340px,90vw)] max-w-none flex-col bg-surface text-foreground open:flex backdrop:bg-foreground/15 backdrop:backdrop-blur-sm"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3">
          <span className="font-primary text-lg font-semibold">
            {en ? "Contents" : "Daftar isi"}
          </span>
          <button
            type="button"
            aria-label={en ? "Close contents" : "Tutup daftar isi"}
            onClick={() => drawer.current.close()}
            className="grid size-11 cursor-pointer place-items-center rounded-control hover:bg-accent"
          >
            <svg
              aria-hidden="true"
              className="size-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav
          aria-label={en ? "All document sections" : "Seluruh bagian dokumen"}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5"
        >
          <p className="mb-3 px-2 text-xs font-semibold text-primary">
            {current === "privacy"
              ? en
                ? "Privacy Policy"
                : "Kebijakan Privasi"
              : en
                ? "Terms of Service"
                : "Syarat & Ketentuan"}
          </p>
          <ul className="space-y-1">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={"#" + section.id}
                  onClick={(event) => navigate(event, section.id)}
                  className="flex min-h-11 gap-3 rounded-control px-2 py-3 text-sm leading-6 hover:bg-accent hover:text-primary"
                >
                  <span>{section.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav
          aria-label={en ? "Other legal pages" : "Halaman legal lainnya"}
          className="grid shrink-0 gap-1 border-t border-border px-5 py-3 text-xs"
        >
          <Link
            href="/terms"
            onClick={() => drawer.current.close()}
            aria-current={current === "terms" ? "page" : undefined}
            className="py-2 aria-[current=page]:font-semibold aria-[current=page]:text-primary"
          >
            {en ? "Terms of Service" : "Syarat & Ketentuan"}
          </Link>
          <Link
            href="/privacy"
            onClick={() => drawer.current.close()}
            aria-current={current === "privacy" ? "page" : undefined}
            className="py-2 aria-[current=page]:font-semibold aria-[current=page]:text-primary"
          >
            {en ? "Privacy Policy" : "Kebijakan Privasi"}
          </Link>
        </nav>
      </dialog>
    </>
  );
}
