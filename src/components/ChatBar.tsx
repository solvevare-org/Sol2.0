"use client";

import { FormEvent, useEffect, useState } from "react";

export function ChatBar() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      setMessage(detail ?? "");
      setOpen(true);
    };
    window.addEventListener("solvevare-chat-open", onOpen);
    return () => window.removeEventListener("solvevare-chat-open", onOpen);
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="fixed bottom-3.5 left-1/2 z-50 w-[calc(100%-24px)] max-w-[760px] -translate-x-1/2">
      {open && (
        <div className="mb-2 rounded-[16px] border border-black/[0.07] bg-[#f5f4f0]/95 p-5 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl" role="dialog" aria-label="Chat with Solvevare">
          {submitted ? (
            <p>
              Thanks for reaching out. Prefer to talk now? Call (661) 548-4013.
            </p>
          ) : (
            <form onSubmit={submit} className="grid gap-3">
              <label className="text-sm font-semibold" htmlFor="chat-message">
                What do you need help with?
              </label>
              <textarea
                id="chat-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                className="min-h-24 rounded-xl border border-black/10 bg-white/70 p-3"
                required
              />
              <input
                name="contact"
                type="text"
                className="h-12 rounded-xl border border-black/10 bg-white/70 px-3"
                placeholder="Email or phone"
                aria-label="Email or phone"
                required
              />
              <button type="submit" className="primary-button">
                Send
              </button>
            </form>
          )}
        </div>
      )}
      <button
        type="button"
        className="flex h-[62px] w-full items-center justify-between rounded-[16px] border border-black/[0.07] bg-[#f5f4f0]/90 px-5 text-left shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span>
          <span className="block text-sm font-medium">Ask anything about Solvevare</span>
          <span className="block text-xs text-[#6e6e73]">A real person from Solvevare reads every chat.</span>
        </span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#111111] text-white" aria-hidden="true">
          ↑
        </span>
      </button>
    </div>
  );
}
