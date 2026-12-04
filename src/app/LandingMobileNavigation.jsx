"use client";

import { useEffect, useRef, useState } from "react";

export default function LandingMobileNavigation({ links }) {
  const drawer = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    function closeOnDesktop() {
      if (desktop.matches) drawer.current?.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="Buka menu"
        aria-controls="landing-mobile-navigation"
        aria-expanded={open}
        onClick={() => {
          drawer.current.showModal();
          setOpen(true);
        }}
        className="col-start-1 row-start-1 grid size-11 cursor-pointer place-items-center rounded-full text-foreground hover:bg-accent lg:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <dialog
        ref={drawer}
        id="landing-mobile-navigation"
        aria-labelledby="landing-menu-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current.close();
        }}
        className="fixed inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-[min(340px,90vw)] max-w-none flex-col overflow-hidden bg-surface text-foreground open:flex backdrop:bg-foreground/15 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 id="landing-menu-title" className="font-primary text-lg font-semibold">Menu</h2>
          <button
            type="button"
            aria-label="Tutup menu"
            autoFocus
            onClick={() => drawer.current.close()}
            className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-accent"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav aria-label="Bagian landing page" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <ul>
            {links.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} onClick={() => drawer.current.close()} className="block rounded-control px-3 py-3 text-sm font-medium hover:bg-accent hover:text-primary">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  );
}
