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
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stage, setStage] = useState<ChatStage>("need");
  const [typing, setTyping] = useState(false);
  const stageRef = useRef<ChatStage>("need");
  const messageId = useRef(0);
  const timers = useRef<number[]>([]);
  const panelRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      setDraft(detail ?? "");
      setOpen(true);
    };
    window.addEventListener("solvevare-chat-open", onOpen);
    return () => window.removeEventListener("solvevare-chat-open", onOpen);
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

  const sendMessage = (text: string, kind: ChatKind = "message") => {
    const value = text.trim();
    if (!value) return;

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

      if (kind === "service") {
        response = "Good pick. What kind of business is it for, and what’s happening right now?";
        nextStage = "business";
      } else if (kind === "human") {
        response = "Of course. What’s the best email or phone number to reach you?";
        nextStage = "contact";
      } else if (currentStage === "need") {
        const topic = CHAT_TOPICS.find(([pattern]) => pattern.test(value));
        response = topic
          ? `We can help with ${topic[1]}. What kind of business is it for?`
          : "Thanks. What kind of business is it?";
        nextStage = "business";
      } else if (currentStage === "business") {
        response = "Got it. What’s the best email or phone number to send a plan and a ballpark price to?";
        nextStage = "contact";
      } else if (currentStage === "contact") {
        const isValidEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
        const isValidPhone = value.replace(/\D/g, "").length >= 7;
        if (isValidEmail || isValidPhone) {
          response = "Thanks! This chat is saved, and a real person from our team will reply during US business hours. Prefer to talk now? Call (661) 548-4013.";
          nextStage = "done";
        } else {
          response = "That doesn’t look like an email or a phone number. Could you check it?";
        }
      } else {
        response = "Added. The team will see it with the rest of your chat.";
      }

      stageRef.current = nextStage;
      setStage(nextStage);
      setMessages((current) => [
        ...current,
        { id: messageId.current++, sender: "solvevare", text: response },
      ]);
      setTyping(false);
    }, 700);
    timers.current.push(timer);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage(draft);
  };

  const hint = stage === "contact" ? "Your email or phone number" : "Ask anything";

  return (
    <>
      {open && (
        <div className="fixed inset-x-0 bottom-[112px] z-[55] flex justify-center px-4 pointer-events-none">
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
              className="flex max-h-[360px] flex-col gap-[14px] overflow-y-auto p-[18px_20px]"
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

      <div className="solvevare-chat-bar fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center px-4 pb-[14px] pointer-events-none">
        <form
          onSubmit={submit}
          className="solvevare-chat-launch relative flex h-[62px] w-full max-w-[760px] items-center gap-[10px] rounded-[31px] border border-[#d9d9de] bg-white py-0 pl-6 pr-[9px] shadow-[0_12px_40px_rgba(0,0,0,0.12)] pointer-events-auto"
        >
          <span
            className="absolute inset-y-0 left-6 flex items-center pointer-events-none"
            aria-hidden="true"
          >
            <span className="solvevare-chat-morph-target">How can Solvevare help you?</span>
          </span>
          {!draft && (
            <span
              className="solvevare-chat-prompt absolute inset-y-0 left-6 flex items-center text-[17px] leading-[1.1] text-[#8e8e93] pointer-events-none"
              aria-hidden="true"
            >
              {hint}
            </span>
          )}
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={() => {
              if (messages.length > 0 && !open) setOpen(true);
            }}
            aria-label="Ask Solvevare anything"
            autoComplete="off"
            className="relative z-[1] h-full min-w-0 flex-1 border-0 bg-transparent text-[17px] text-[#1d1d1f] outline-none"
          />
          <button
            className="solvevare-chat-send grid h-11 w-11 shrink-0 place-items-center rounded-full border-0 text-white"
            type="submit"
            aria-label="Send"
            style={{ backgroundColor: draft.trim() ? "#111111" : "#c7c7cc" }}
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
        <p className="solvevare-chat-caption mt-2 text-xs text-[#86868b]">
          A real person from Solvevare reads every chat.
        </p>
      </div>
    </>
  );
}
