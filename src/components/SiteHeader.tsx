"use client";

import Link from "next/link";
import { useState } from "react";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const openChat = (message: string) => {
    window.dispatchEvent(new CustomEvent("solvevare-chat-open", {
      detail: { message, kind: "human" },
    }));
  };

  return (
    <div className="agentic-nav-shell pointer-events-none">
      <header className="agentic-nav pointer-events-auto" aria-label="Primary navigation">
        <div className="agentic-nav-inner">
        <Link href="/" aria-label="Solvevare homepage" className="agentic-brand">
          <span className="agentic-brand-mark" aria-hidden="true">SV</span>
          <span className="agentic-brand-name">Solvevare</span>
        </Link>
        <div className="agentic-nav-links" aria-label="Main navigation">
          <Link href="/services/">Services</Link>
          <Link href="/#industries-heading">Industries</Link>
          <Link href="/#services-heading">Process</Link>
          <Link href="/contact/">Contact</Link>
        </div>
        <div className="agentic-nav-actions">
          <button
            type="button"
            className="agentic-nav-cta"
            onClick={() => openChat("I want to talk to a person at Solvevare.")}
          >
            TALK TO US
          </button>
        <button
          type="button"
          className={`agentic-menu ${open ? "open" : ""}`}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
          <span />
        </button>
        </div>
        </div>
        <nav
          className={`agentic-mobile-menu ${open ? "open" : ""}`}
          aria-label="Mobile navigation"
          aria-hidden={!open}
          inert={!open}
        >
        <div className="agentic-mobile-menu-inner">
          <Link href="/services/" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>Services</Link>
          <Link href="/#industries-heading" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>Industries</Link>
          <Link href="/#services-heading" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>Process</Link>
          <Link href="/contact/" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>Contact</Link>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            className="mt-1 min-h-11 rounded-[10px] border border-black/10 bg-white/60 text-left px-3 text-sm"
            onClick={() => {
              setOpen(false);
              openChat("I want to talk to a person at Solvevare.");
            }}
          >
            Talk to us
          </button>
        </div>
      </nav>
      </header>
    </div>
  );
}
