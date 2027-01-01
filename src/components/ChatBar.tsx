"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  buildChatRequest,
  buildConversationSummary,
  buildLeadSubmission,
  describeLeadOutcome,
  LeadSubmissionError,
  submitLead,
  type ChatMessage,
  type ChatSource,
} from "@/lib/chatbot/ui/chat-flow";
import type { RetrievalContext } from "@/lib/chatbot/retrieval/types";
import {
  contactValueSchema,
  hasMeaningfulLeadValue,
  isContactLike,
  locationValueSchema,
} from "@/lib/validation/contact";
import { HUMAN_REQUEST, CANCEL_REQUEST, isContactPageRequest, isLeadInterruption } from "@/lib/chatbot/ai/conversation";

type ChatStage = "need" | "name" | "business" | "location" | "contact" | "done";
type ChatKind = "message" | "service" | "human";
type ChatEventDetail =
  | string
  | {
      message: string;
      kind?: ChatKind;
    };
type ChatApiResult = {
  ok?: boolean;
  status?: string;
  answer?: string;
  confidence?: string;
  sources?: ChatSource[];
  selectedContext?: RetrievalContext;
  handoff?: boolean;
  message?: string;
  generalGuidance?: boolean;
};

export function ChatBar() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [contextualInquiry, setContextualInquiry] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stage, setStage] = useState<ChatStage>("need");
  const [inputError, setInputError] = useState("");
  const [typing, setTyping] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedContext, setSelectedContext] =
    useState<RetrievalContext>({});
  const pendingKindRef = useRef<ChatKind | null>(null);
  const stageRef = useRef<ChatStage>("need");
  const leadRef = useRef<{
    need: string;
    name: string;
    business: string;
    location: string;
    interestedService?: string;
  }>({
    need: "",
    name: "",
    business: "",
    location: "",
    interestedService: undefined,
  });
  const submissionKey = useRef<string | null>(null);
  const busyRef = useRef(false);
  const activeRequestRef = useRef<AbortController | null>(null);
  const conversationVersionRef = useRef(0);
  const messageId = useRef(0);
  const dockRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<ChatEventDetail>).detail;
      setOpen(true);
      if (typing || submitting) return;

      setContextualInquiry(
        typeof detail === "object" && detail !== null &&
        (detail.kind === undefined || detail.kind === "service"),
      );
      pendingKindRef.current =
        typeof detail === "object" && detail !== null
          ? detail.kind ?? null
          : null;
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

  const sendLead = async (contact: string, signal: AbortSignal) => {
    if (!submissionKey.current) submissionKey.current = crypto.randomUUID();
    return await submitLead(
      buildLeadSubmission({
        idempotencyKey: submissionKey.current,
        need: leadRef.current.need,
        name: leadRef.current.name,
        business: leadRef.current.business,
        location: leadRef.current.location,
        interestedService: leadRef.current.interestedService,
        conversationSummary: buildConversationSummary(messages),
        contact,
        website: websiteRef.current?.value ?? "",
      }),
      fetch,
      signal,
    );
  };

  const resetConversation = () => {
    conversationVersionRef.current += 1;
    activeRequestRef.current?.abort();
    activeRequestRef.current = null;
    busyRef.current = false;
    setSubmitting(false);
    setMessages([]);
    setDraft("");
    setInputError("");
    setTyping(false);
    setSelectedContext({});
    setContextualInquiry(false);
    pendingKindRef.current = null;
    stageRef.current = "need";
    setStage("need");
    leadRef.current = { need: "", name: "", business: "", location: "" };
    submissionKey.current = null;
    messageId.current = 0;
  };

  const requestChat = async (value: string, signal: AbortSignal) => {
    const request = buildChatRequest(
      messages,
      value,
      selectedContext,
    );
    const response = await fetch("/api/chat/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
    }).catch(() => { throw new Error("The chat is taking longer than expected or the connection was interrupted. Please try again."); });
    let result: ChatApiResult | null = null;
    try {
      result = (await response.json()) as ChatApiResult;
    } catch {
      result = null;
    }
    if (!response.ok || !result?.ok || !result.answer) {
      throw new Error(
        result?.message ??
          "We couldn’t reach the chat service just now. Please try again.",
      );
    }
    return result;
  };

  const sendMessage = async (
    text: string,
    kind: ChatKind = "message",
  ) => {
    const value = text.trim();
    if (!value || busyRef.current || typing || submitting) return;
    busyRef.current = true;
    const operationVersion = conversationVersionRef.current;
    const requestController = new AbortController();
    activeRequestRef.current = requestController;
    const userMessage: ChatMessage = {
      id: messageId.current++,
      sender: "user",
      text: value,
    };

    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setOpen(true);
    setTyping(true);

    let currentStage = stageRef.current;
    const finish = (
      reply: string,
      stage: ChatStage,
      sources?: ChatSource[],
      handoff?: boolean,
      generalGuidance?: boolean,
    ) => {
      if (conversationVersionRef.current !== operationVersion) return;
      stageRef.current = stage;
      setStage(stage);
      const assistantMessage: ChatMessage = {
        id: messageId.current++,
        sender: "solvevare",
        text: reply,
        sources,
        handoff,
        generalGuidance,
      };
      setMessages((current) => [...current, assistantMessage]);
      setTyping(false);
      busyRef.current = false;
      if (activeRequestRef.current === requestController) {
        activeRequestRef.current = null;
      }
    };

    if (CANCEL_REQUEST.test(value)) {
      leadRef.current = { need: "", name: "", business: "", location: "" };
      submissionKey.current = null;
      setContextualInquiry(false);
      pendingKindRef.current = null;
      setSelectedContext({});
      setMessages([userMessage]);
      finish("No problem—I've stopped collecting your details. What would you like to discuss instead?", "need");
      return;
    }

    if ((kind === "human" || HUMAN_REQUEST.test(value)) && !isContactPageRequest(value)) {
      if (currentStage === "need" || currentStage === "done") {
        leadRef.current = { need: value, name: "", business: "", location: "" };
        submissionKey.current = null;
        finish("Of course. What’s your name?", "name");
      } else {
        const nextDetail =
          currentStage === "name"
            ? "your name"
            : currentStage === "business"
              ? "your business details"
              : currentStage === "location"
                ? "your business location"
                : "your email or phone number";
        finish(
          `Of course. I'll keep the details you've already shared. Please continue with ${nextDetail}, or type cancel.`,
          currentStage,
        );
      }
      return;
    }

    if (currentStage === "contact" && isContactLike(value)) {
      const parsedContact = contactValueSchema.safeParse(value);
      if (!parsedContact.success) {
        setDraft(value);
        finish(
          "Please enter a valid email address, e.g. name@example.com, or a phone number with 7–15 digits.",
          "contact",
        );
        return;
      }
      setSubmitting(true);
      try {
        const delivery = await sendLead(parsedContact.data, requestController.signal);
        finish(describeLeadOutcome(delivery), "done");
      } catch (error: unknown) {
        const retryable =
          error instanceof LeadSubmissionError && error.retryable;
        if (retryable) setDraft(value);
        finish(
          error instanceof Error
            ? error.message
            : "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact our team for a status update.",
          retryable ? "contact" : "done",
        );
      } finally {
        if (conversationVersionRef.current === operationVersion) {
          setSubmitting(false);
        }
      }
      return;
    }

    if (kind === "service") {
      leadRef.current = {
        need: value,
        name: "",
        business: "",
        location: "",
        interestedService: value.replace(/^I’m interested in –\s*/i, ""),
      };
      submissionKey.current = null;
      currentStage = "need";
    }

    const conversationalStatement =
      /\b(?:i|we)\s+(?:need|want)\s+(?:help|advice|information|to know|to discuss)\b|\b(?:actually|by the way|different question|new question|separate question)\b/i.test(value) ||
      (currentStage !== "business" &&
        /\b(?:i|we|my|our)\b.{0,50}\b(?:run|own|have|miss|keep|manage|operate|issue|problem)\b/i.test(value));
    if (
      ["name", "business", "location", "contact"].includes(currentStage) &&
      (isLeadInterruption(value) || conversationalStatement)
    ) {
      try {
        const result = await requestChat(value, requestController.signal);
        if (result.selectedContext) setSelectedContext(result.selectedContext);
        finish(`${result.answer} When you're ready, you can continue with ${currentStage === "name" ? "your name" : currentStage === "business" ? "your business details" : currentStage === "location" ? "your business location" : "your email or phone number"}, or type cancel.`, currentStage, result.sources, result.handoff, result.generalGuidance);
      } catch {
        finish("I couldn't get an answer just now. You can ask again, continue with your details, or type cancel.",currentStage);
      }
      return;
    }

    if (currentStage === "name") {
      if (value.length > 100) { setDraft(value); finish("Please enter a name of up to 100 characters, or type cancel.", "name"); return; }
      if (contactValueSchema.safeParse(value).success) {
        setDraft(value);
        finish("That looks like contact information, not a name. Please enter your name.", "name");
        return;
      }
      if (!hasMeaningfulLeadValue(value)) { setDraft(value); finish("Please enter a name containing at least one letter or number.", "name"); return; }
      leadRef.current.name = value;
      finish(
        "Thanks. What kind of business is it?",
        "business",
      );
      return;
    }

    if (currentStage === "business") {
      if (value.length > 300) { setDraft(value); finish("Please keep your business details within 300 characters, or type cancel.", "business"); return; }
      if (contactValueSchema.safeParse(value).success) {
        setDraft(value);
        finish("That looks like contact information, not business details. Please enter your business type or name.", "business");
        return;
      }
      if (!hasMeaningfulLeadValue(value)) { setDraft(value); finish("Please enter business details containing at least one letter or number.", "business"); return; }
      leadRef.current.business = value;
      finish(
        "Got it. Where is your business located? A city and region is enough.",
        "location",
      );
      return;
    }

    if (currentStage === "location") {
      if (value.length > 200) { setDraft(value); finish("Please keep your business location within 200 characters.", "location"); return; }
      if (!locationValueSchema.safeParse(value).success) {
        setDraft(value);
        finish("Please enter a valid city, region, country or address—not an email or phone number.", "location");
        return;
      }
      leadRef.current.location = value;
      finish(
        "Thanks. What’s the best email or phone number for the Solvevare team to reach you?",
        "contact",
      );
      return;
    }

    if (currentStage === "contact") {
      const parsedContact = contactValueSchema.safeParse(value);
      if (!parsedContact.success) {
        const emailLike = /@|\./.test(value) && /\p{L}/u.test(value);
        const message = emailLike
          ? "Please enter a valid email address, e.g. name@example.com."
          : "Please enter a valid email address, e.g. name@example.com, or a phone number with 7–15 digits.";
        setDraft(value);
        finish(
          message,
          "contact",
        );
        return;
      }

      setSubmitting(true);
      try {
        const delivery = await sendLead(parsedContact.data, requestController.signal);
        finish(describeLeadOutcome(delivery), "done");
      } catch (error: unknown) {
        const retryable =
          error instanceof LeadSubmissionError && error.retryable;
        if (retryable) setDraft(value);
        finish(
          error instanceof Error
            ? error.message
            : "We couldn’t send your message just now. Your details are still here; please try again.",
          retryable ? "contact" : "done",
        );
      } finally {
        if (conversationVersionRef.current === operationVersion) {
          setSubmitting(false);
        }
      }
      return;
    }

    try {
      const result = await requestChat(value, requestController.signal);
      if (result.selectedContext) {
        setSelectedContext(result.selectedContext);
      }
      finish(
        result.answer ?? "I couldn’t find an approved answer for that.",
        kind === "service" && result.status === "answered" ? "name" : "need",
        result.sources,
        result.handoff,
        result.generalGuidance,
      );
      if (kind === "service" && result.status === "answered") {
        finish("What’s your name?", "name");
      }
    } catch (error: unknown) {
      finish(
        error instanceof Error
          ? error.message
          : "We couldn’t reach the chat service just now. Please try again.",
        "need",
        undefined,
        true,
      );
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (typing || submitting) return;
    if (!draft.trim()) {
      if (stageRef.current === "contact") {
        setInputError("Please enter a valid email address, e.g. name@example.com.");
      }
      return;
    }
    setInputError("");
    inputRef.current?.focus({ preventScroll: true });
    const kind =
      pendingKindRef.current ??
      (contextualInquiry ? "service" : "message");
    pendingKindRef.current = null;
    void sendMessage(draft, kind);
    setContextualInquiry(false);
  };

  const inputStage = contextualInquiry ? "need" : stage;
  const hint =
    inputStage === "name"
      ? "Your name"
      : inputStage === "business"
        ? "Your business"
        : inputStage === "location"
          ? "Business location"
        : inputStage === "contact"
          ? "Your email or phone number"
          : "Ask anything";
  const inputMaxLength =
    inputStage === "name"
      ? 100
      : inputStage === "business"
        ? 300
        : inputStage === "location"
      ? 200
      : inputStage === "contact"
        ? 254
        : 2000;
  const websiteRef = useRef<HTMLInputElement>(null);

  return (
    <div ref={dockRef} className="relative z-[1000] isolate">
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
                onClick={resetConversation}
                aria-label="Reset conversation"
                className="rounded-full border-0 bg-transparent px-2 py-1 text-xs text-[#515157]"
              >
                Reset
              </button>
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
                      <div className="min-w-0">
                        <p className="m-0 text-[15.5px] leading-[1.55] text-[#1d1d1f]">
                          {message.text}
                        </p>
                        {message.generalGuidance && <p className="mt-1 text-xs text-[#86868b]">General guidance · project details need confirmation</p>}
                        {message.sources && message.sources.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                            {message.sources.map((source) => (
                              <a
                                key={source.chunkId}
                                href={source.sourceUrl}
                                className="underline underline-offset-4"
                              >
                                {source.title}
                              </a>
                            ))}
                          </div>
                        )}
                        {message.handoff && (
                          <a
                            href={message.sources?.find(source => source.sourceUrl === "/contact/")?.sourceUrl ?? "https://calendly.com/solvevare"}
                            className="mt-2 inline-block text-xs font-medium underline underline-offset-4"
                          >
                            {message.sources?.some(source => source.sourceUrl === "/contact/") ? "Contact the team" : "Book a 15-minute call"}
                          </a>
                        )}
                      </div>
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
        {inputError && (
          <p
            id="solvevare-chat-input-error"
            className="mb-1 max-w-[760px] text-xs text-[#b42318]"
            role="alert"
          >
            {inputError}
          </p>
        )}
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
            onChange={(event) => {
              setDraft(event.target.value);
              setInputError("");
            }}
            readOnly={typing || submitting}
            maxLength={inputMaxLength}
            onFocus={() => {
              if (messages.length > 0 && !open) setOpen(true);
            }}
            aria-label={hint}
            aria-invalid={Boolean(inputError)}
            aria-describedby={inputError ? "solvevare-chat-input-error" : undefined}
            autoComplete="off"
            className="relative z-[1] h-full min-w-0 flex-1 border-0 bg-transparent text-[17px] text-[#1d1d1f] outline-none"
          />
          <button
            className="solvevare-chat-send grid h-11 w-11 shrink-0 place-items-center rounded-full border-0 text-white"
            type="submit"
            aria-label="Send"
            disabled={typing || submitting || (!draft.trim() && inputStage !== "contact")}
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
