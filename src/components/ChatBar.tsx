"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

type ChatMessage = {
  id: number;
  sender: "user" | "solvevare";
  text: string;
};

type ChatStage = "need" | "business" | "contact" | "done";
type ChatKind = "message" | "service" | "human";

const CHAT_TOPICS: Array<[RegExp, string]> = [
  [/go ?high ?level|\bghl\b/i, "GoHighLevel"],
  [/miss(ed|ing)? (a |our )?calls?|receptionist|answering|voicemail/i, "an AI receptionist"],
  [/\bcaller\b|cold call|call back/i, "an AI caller"],
  [/chat ?bot|website chat/i, "a website chatbot"],
  [/\bmeta\b|facebook|instagram/i, "Meta ads"],
  [/google ads|\bppc\b/i, "Google Ads"],
  [/\bseo\b/i, "SEO"],
  [/website|wordpress|shopify/i, "a website"],
  [/\bcrm\b/i, "a CRM"],
  [/\bapps?\b/i, "an app"],
  [/\baws\b|hosting|server/i, "hosting"],
  [/\bads\b|more leads/i, "getting more leads"],
];

export function ChatBar() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [contextualInquiry, setContextualInquiry] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stage, setStage] = useState<ChatStage>("need");
  const [typing, setTyping] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const stageRef = useRef<ChatStage>("need");
  const leadRef = useRef({ need: "", business: "" });
  const submissionKey = useRef<string | null>(null);
  const messageId = useRef(0);
  const timers = useRef<number[]>([]);
  const dockRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<string | { message: string }>).detail;
      setOpen(true);
      if (typing || submitting) return;

      setContextualInquiry(typeof detail === "object" && detail !== null);
      setDraft(typeof detail === "string" ? detail : detail?.message ?? "");
      inputRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("solvevare-chat-open", onOpen);
    return () => window.removeEventListener("solvevare-chat-open", onOpen);
  }, [typing, submitting]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const dock = dockRef.current;
    if (!viewport || !dock) return;

    const updateViewport = () => {
      const inset = viewport.scale === 1
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
        : 0;
      dock.style.setProperty("--chat-keyboard-inset", inset + "px");
      dock.style.setProperty("--chat-visible-height", viewport.height + "px");
    };
    updateViewport();
    viewport.addEventListener("resize", updateViewport);
    viewport.addEventListener("scroll", updateViewport);
    return () => {
      viewport.removeEventListener("resize", updateViewport);
      viewport.removeEventListener("scroll", updateViewport);
    };
  }, []);

  useEffect(() => {
    return () => timers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (!open || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    panelRef.current?.animate(
      [
        { opacity: 0, transform: "translateY(18px) scale(0.98)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ],
      { duration: 460, easing: "cubic-bezier(.32,.72,0,1)" },
    );
  }, [open]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open, typing]);

  const submitLead = async (contact: string) => {
    if (!submissionKey.current) submissionKey.current = crypto.randomUUID();

    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idempotencyKey: submissionKey.current,
        need: leadRef.current.need,
        business: leadRef.current.business,
        contact,
        website: websiteRef.current?.value ?? "",
      }),
    });

    let result: { ok?: boolean; message?: string } | null = null;
    try {
      result = (await response.json()) as { ok?: boolean; message?: string };
    } catch {
      result = null;
    }

    if (!response.ok || !result?.ok) {
      throw new Error(
        result?.message ?? "We couldn’t send your message just now. Your details are still here; please try again.",
      );
    }
  };

  const sendMessage = (text: string, kind: ChatKind = "message") => {
    const value = text.trim();
    if (!value || typing || submitting) return;

    setMessages((current) => [
      ...current,
      { id: messageId.current++, sender: "user", text: value },
    ]);
    setDraft("");
    setOpen(true);
    setTyping(true);

    let timer = 0;
    timer = window.setTimeout(() => {
      timers.current = timers.current.filter((item) => item !== timer);

      const currentStage = stageRef.current;
      let nextStage = currentStage;
      let response: string;
      const finish = (reply: string, stage: ChatStage) => {
        stageRef.current = stage;
        setStage(stage);
        setMessages((current) => [
          ...current,
          { id: messageId.current++, sender: "solvevare", text: reply },
        ]);
        setTyping(false);
      };

      if (kind === "service") {
        leadRef.current = { need: value, business: "" };
        submissionKey.current = null;
        response = "Good pick. What kind of business is it for, and what’s happening right now?";
        nextStage = "business";
      } else if (kind === "human") {
        leadRef.current.need = value;
        response = "Of course. What kind of business is it, and what would you like to discuss?";
        nextStage = "business";
      } else if (currentStage === "need") {
        leadRef.current.need = value;
        const topic = CHAT_TOPICS.find(([pattern]) => pattern.test(value));
        response = topic
          ? `We can help with ${topic[1]}. What kind of business is it for?`
          : "Thanks. What kind of business is it?";
        nextStage = "business";
      } else if (currentStage === "business") {
        leadRef.current.business = value;
        response = "Got it. What’s the best email or phone number for the Solvevare team to reach you?";
        nextStage = "contact";
      } else if (currentStage === "contact") {
        const isValidEmail = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(value);
        const digitCount = value.replace(/\D/g, "").length;
        const isValidPhone =
          /^\+?[0-9][0-9 ().-]*$/.test(value) && digitCount >= 7 && digitCount <= 15;
        if (isValidEmail || isValidPhone) {
          setSubmitting(true);
          void submitLead(value)
            .then(() => {
              finish(
                "Thanks! Solvevare’s email server accepted your message. A real person from Solvevare reads every chat.",
                "done",
              );
            })
            .catch((error: unknown) => {
              setDraft(value);
              finish(
                error instanceof Error
                  ? error.message
                  : "We couldn’t send your message just now. Your details are still here; please try again.",
                "contact",
              );
            })
            .finally(() => setSubmitting(false));
          return;
        } else {
          response = "That doesn’t look like an email or a phone number. Could you check it?";
          setDraft(value);
        }
      } else {
        response = "Thanks for sharing that. What else would you like to know?";
      }

      finish(response, nextStage);
    }, 700);
    timers.current.push(timer);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.trim() || typing || submitting) return;
    inputRef.current?.focus({ preventScroll: true });
    sendMessage(draft, contextualInquiry ? "service" : "message");
    setContextualInquiry(false);
  };

  const inputStage = contextualInquiry ? "need" : stage;
  const hint = inputStage === "contact" ? "Your email or phone number" : "Ask anything";
  const websiteRef = useRef<HTMLInputElement>(null);

  return (
    <div ref={dockRef}>
      {open && (
        <div className="solvevare-chat-panel fixed inset-x-0 z-[55] flex justify-center px-4 pointer-events-none">
          <section
            ref={panelRef}
            className="pointer-events-auto w-[760px] max-w-full overflow-hidden rounded-[24px] border border-[#e5e5ea] bg-white shadow-[0_24px_70px_rgba(0,0,0,0.16)]"
            role="dialog"
            aria-label="Conversation with Solvevare"
          >
            <div className="flex items-center gap-[10px] border-b border-[#f0f0f2] py-3 pl-[18px] pr-[14px]">
              <span
                aria-hidden="true"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#111111] text-[11.5px] font-bold italic text-white"
              >
                SV
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold">Solvevare</span>
                <span className="block text-xs text-[#86868b]">
                  A real person replies during US business hours
                </span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Hide conversation"
                className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full border-0 bg-[#f2f2f7] text-[#111111]"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="m4 6 4 4 4-4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
              </button>
            </div>
            <div
              ref={listRef}
              className="solvevare-chat-messages flex flex-col gap-[14px] overflow-y-auto overscroll-contain p-[18px_20px]"
              aria-live="polite"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.sender === "solvevare" ? (
                    <div className="flex max-w-[88%] items-start gap-[10px]">
                      <span
                        aria-hidden="true"
                        className="mt-px grid h-6 w-6 shrink-0 place-items-center rounded-[7px] bg-[#111111] text-[10px] font-bold italic text-white"
                      >
                        SV
                      </span>
                      <p className="m-0 text-[15.5px] leading-[1.55] text-[#1d1d1f]">
                        {message.text}
                      </p>
                    </div>
                  ) : (
                    <p className="m-0 max-w-[80%] rounded-[20px] bg-[#f2f2f7] px-[15px] py-[10px] text-[15.5px] leading-[1.45] text-[#1d1d1f]">
                      {message.text}
                    </p>
                  )}
                </div>
              ))}
              {typing && (
                <div className="flex items-center gap-[10px]">
                  <span
                    aria-hidden="true"
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] bg-[#111111] text-[10px] font-bold italic text-white"
                  >
                    SV
                  </span>
                  <span className="flex gap-[5px]" aria-hidden="true">
                    <span className="solvevare-chat-dot" />
                    <span className="solvevare-chat-dot [animation-delay:200ms]" />
                    <span className="solvevare-chat-dot [animation-delay:400ms]" />
                  </span>
                  <span className="sr-only" role="status">Solvevare is typing</span>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <div className="solvevare-chat-bar fixed inset-x-0 z-[60] flex flex-col items-center px-4 pointer-events-none">
        <form
          onSubmit={submit}
          aria-busy={submitting}
          style={{ backdropFilter: "blur(18px) saturate(1.25)", WebkitBackdropFilter: "blur(18px) saturate(1.25)" }}
          className="solvevare-chat-launch relative flex h-[62px] w-full max-w-[760px] items-center gap-[10px] rounded-[31px] border py-0 pl-6 pr-[9px] shadow-[0_12px_40px_rgba(0,0,0,0.12)] pointer-events-auto"
        >
          <input
            ref={websiteRef}
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute -left-[10000px] h-px w-px opacity-0"
          />
          <span
            className="absolute inset-y-0 left-6 flex items-center pointer-events-none"
            aria-hidden="true"
          >
            <span className="solvevare-chat-morph-target">How can Solvevare help you?</span>
          </span>
          {!draft && (
            <span
              className="solvevare-chat-prompt absolute inset-y-0 left-6 flex items-center text-[17px] leading-[1.1] text-[#515157] pointer-events-none"
              aria-hidden="true"
            >
              {hint}
            </span>
          )}
          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            readOnly={typing || submitting}
            maxLength={inputStage === "business" ? 300 : inputStage === "contact" ? 254 : 2000}
            onFocus={() => {
              if (messages.length > 0 && !open) setOpen(true);
            }}
            aria-label={hint}
            autoComplete="off"
            className="relative z-[1] h-full min-w-0 flex-1 border-0 bg-transparent text-[17px] text-[#1d1d1f] outline-none"
          />
          <button
            className="solvevare-chat-send grid h-11 w-11 shrink-0 place-items-center rounded-full border-0 text-white"
            type="submit"
            aria-label="Send"
            disabled={typing || submitting || !draft.trim()}
            style={{
              backgroundColor: draft.trim() && !typing && !submitting ? "#111111" : "#c7c7cc",
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M9 14V4M4.5 8.5 9 4l4.5 4.5"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.2"
              />
            </svg>
          </button>
        </form>
        <p className="solvevare-chat-caption mt-1 rounded-full bg-[#f5f4f0] px-2 py-0.5 text-xs text-[#515157]">
          A real person from Solvevare reads every chat.
        </p>
      </div>
    </div>
  );
}
