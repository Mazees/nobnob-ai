"use client";

import { useEffect, useState } from "react";

const result = {
  label: "Potensi Melonjak",
  color: "text-success",
  background: "bg-success-soft",
  bars: [18, 26, 32, 45, 42, 65, 76, 96],
};
const stages = [
  { label: "Caption", path: "M4 5h16v11H9l-5 4V5ZM8 9h8m-8 3h5" },
  { label: "Hashtag", path: "m9 3-3 18M18 3l-3 18M3 9h18M2 15h18" },
  {
    label: "Durasi",
    path: "M12 8v4l3 2M9 2h6M12 2v3M7 5 5 3M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  },
  { label: "Jadwal", path: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-10 5h4" },
];
function Icon({ path, className = "size-4" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

export default function PredictionSimulation({ inputs, disabled }) {
  const inputKey = JSON.stringify(inputs);
  const [run, setRun] = useState({
    phase: "idle",
    step: 0,
    inputKey: null,
    sequence: 0,
  });
  const phase = run.inputKey === inputKey ? run.phase : "idle";
  const running = phase === "running";
  const complete = phase === "complete";
  useEffect(() => {
    if (!running) return;
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 120
      : 550;
    const timer = setTimeout(
      () =>
        setRun((current) =>
          current.step < 3
            ? { ...current, step: current.step + 1 }
            : { ...current, phase: "complete" },
        ),
      delay,
    );
    return () => clearTimeout(timer);
  }, [running, run.step, inputKey]);
  function calculate() {
    setRun((current) => ({
      phase: "running",
      step: 0,
      inputKey,
      sequence: current.sequence + 1,
    }));
  }
  return (
    <section
      aria-label="Simulasi prediksi performa"
      className="overflow-hidden rounded-card border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Prediksi performa</h2>
        <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-medium text-primary">
          Simulasi
        </span>
      </div>
      <div
        key={run.sequence}
        data-phase={phase}
        className="relative mt-4 grid h-40 place-items-center overflow-hidden rounded-control border border-border/60 bg-background/60"
      >
        {complete ? (
          <div className="prediction-result flex h-full w-full flex-col items-center justify-center gap-2 px-5">
            <div
              aria-hidden="true"
              className="flex h-14 w-36 items-end justify-center gap-1.5"
            >
              {result.bars.map((height, index) => (
                <span
                  key={index}
                  className="prediction-result-bar w-3 origin-bottom rounded-t-sm bg-primary/65"
                  style={{
                    height: `${height}%`,
                    animationDelay: `${index * 45}ms`,
                  }}
                />
              ))}
            </div>
            <span
              className={`mt-1 rounded-full px-3 py-1.5 text-xs font-semibold ${result.background} ${result.color}`}
            >
              {result.label}
            </span>
            <span className="text-[10px] text-muted">Contoh hasil</span>
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              className={`absolute h-[104px] w-[142px] rounded-xl border border-sidebar-border bg-sidebar/50 transition-transform duration-500 ${running ? "-rotate-6 translate-x-2" : "-rotate-6 translate-x-1"}`}
            />
            <div
              className={`prediction-sheet relative w-[142px] overflow-hidden rounded-xl border border-border bg-surface px-3 py-3 shadow-xs ${running ? "is-scanning" : ""}`}
            >
              <div className="mb-2 flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-sidebar text-primary">
                  <Icon path="M4 5h16v14H4zM10 9l5 3-5 3V9Z" />
                </span>
                <span className="truncate text-[10px] font-semibold">
                  {inputs[0]?.trim() || "Kontenmu"}
                </span>
              </div>
              <div aria-hidden="true" className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-border/70" />
                <div className="h-1.5 w-4/5 rounded-full bg-border/60" />
                <div className="h-1.5 w-3/5 rounded-full bg-sidebar-active" />
              </div>
              <div className="mt-3 flex justify-between text-[9px] text-muted">
                <span>{inputs[3] || "00:00:00"}</span>
                <span className="text-primary">#</span>
              </div>
            </div>
            {running && (
              <div
                aria-hidden="true"
                className="prediction-scan-beam pointer-events-none absolute inset-x-5 top-3 h-px"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3"
            >
              <span className="absolute top-0 left-0 size-3 border-t border-l border-primary/30" />
              <span className="absolute top-0 right-0 size-3 border-t border-r border-primary/30" />
              <span className="absolute bottom-0 left-0 size-3 border-b border-l border-primary/30" />
              <span className="absolute right-0 bottom-0 size-3 border-r border-b border-primary/30" />
            </div>
          </>
        )}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
        {stages.map((stage, index) => {
          const finished = complete || (running && index < run.step);
          const active = running && index === run.step;
          return (
            <div
              key={stage.label}
              className={`grid justify-items-center gap-1.5 rounded-control py-2 transition-colors duration-300 ${active ? "prediction-signal bg-sidebar text-primary" : finished ? "bg-success-soft/70 text-success" : "text-muted"}`}
            >
              <Icon path={finished ? "m5 12 4 4L19 6" : stage.path} />
              <span className="text-[9px]">{stage.label}</span>
            </div>
          );
        })}
      </div>
      <p
        role="status"
        className="mt-2 min-h-4 text-center text-[10px] text-muted"
      >
        {running
          ? `${stages[run.step].label}…`
          : complete
            ? "Simulasi selesai"
            : ""}
      </p>
      <button
        type="button"
        onClick={calculate}
        disabled={running || disabled}
        className="mt-3 flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-default disabled:opacity-60"
      >
        <Icon
          path={
            running
              ? "M4 5h16M4 12h16M4 19h16M8 3v4m8 3v4m-6 3v4"
              : "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"
          }
        />
        {running
          ? "Memindai konten…"
          : complete
            ? "Hitung Ulang"
            : "Hitung Prediksi"}
      </button>
    </section>
  );
}
