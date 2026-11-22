"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const key = "nobnob:legal-language";
let fallback = "id";
let memoryOnly = false;
function readLanguage() {
  if (memoryOnly) return fallback;
  try {
    return localStorage.getItem(key) === "en" ? "en" : "id";
  } catch {
    return fallback;
  }
}
function writeLanguage(value) {
  fallback = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    memoryOnly = true;
  }
  window.dispatchEvent(new Event(key));
}

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(key, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(key, callback);
  };
}
export function useLegalLanguage() {
  return useSyncExternalStore(subscribe, readLanguage, () => "id");
}

function LanguageFlag({ language }) {
  return (
    <svg
      aria-hidden="true"
      className="h-[18px] w-6 shrink-0 overflow-hidden rounded-[3px] border border-border"
      viewBox="0 0 32 24"
    >
      {language === "id" ? (
        <>
          <path fill="#ffffff" d="M0 0h32v24H0z" />
          <path fill="#e31b23" d="M0 0h32v12H0z" />
        </>
      ) : (
        <>
          <path fill="#012169" d="M0 0h32v24H0z" />
          <path stroke="#ffffff" strokeWidth="6" d="m0 0 32 24M32 0 0 24" />
          <path stroke="#c8102e" strokeWidth="2" d="m0 0 32 24M32 0 0 24" />
          <path stroke="#ffffff" strokeWidth="8" d="M16 0v24M0 12h32" />
          <path stroke="#c8102e" strokeWidth="4" d="M16 0v24M0 12h32" />
        </>
      )}
    </svg>
  );
}

export default function LegalLanguageSwitcher({ language }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function choose(value) {
    writeLanguage(value);
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div
      ref={root}
      className="fixed right-4 bottom-5 z-40 sm:right-6"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      {open && (
        <div
          id="legal-language-options"
          role="group"
          aria-label={language === "en" ? "Select language" : "Pilih bahasa"}
          className="absolute right-0 bottom-full mb-2 w-52 rounded-card border border-border bg-surface p-1.5 shadow-lg"
        >
          {[
            { value: "id", label: "Bahasa Indonesia" },
            { value: "en", label: "English" },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={language === item.value}
              onClick={() => choose(item.value)}
              className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-left text-sm hover:bg-accent aria-pressed:bg-sidebar aria-pressed:text-primary"
            >
              <LanguageFlag language={item.value} />
              <span className="flex-1">{item.label}</span>
              {language === item.value && (
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
      <button
        ref={trigger}
        type="button"
        aria-label={language === "en" ? "Change language" : "Ubah bahasa"}
        aria-expanded={open}
        aria-controls="legal-language-options"
        onClick={() => setOpen(!open)}
        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground shadow-md hover:bg-accent"
      >
        <LanguageFlag language={language} />
        <span>{language === "en" ? "English" : "Bahasa Indonesia"}</span>
        <svg
          aria-hidden="true"
          className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}
