import type { ConversationMessage } from "@/lib/chatbot/ai/types";
import type { RetrievalContext } from "@/lib/chatbot/retrieval/types";

export type ChatSource = {
  chunkId: string;
  documentId: string;
  sourceUrl: string;
  title: string;
};

export type ChatMessage = {
  generalGuidance?: boolean;
  id: number;
  sender: "user" | "solvevare";
  text: string;
  sources?: ChatSource[];
  handoff?: boolean;
};

export type ChatRequestPayload = {
  requestId: string;
  message: string;
  conversation: ConversationMessage[];
  context?: RetrievalContext;
};

export type LeadSubmissionPayload = {
  idempotencyKey: string;
  need: string;
  name?: string;
  business: string;
  interestedService?: string;
  conversationSummary?: string;
  contact: string;
  website: string;
};

export function buildConversationHistory(
  messages: readonly ChatMessage[],
  limit = 8,
): ConversationMessage[] {
  return messages
    .slice(-limit)
    .map((message) => ({
      role:
        message.sender === "user"
          ? ("user" as const)
          : ("assistant" as const),
      content: message.text,
    }));
}

export function buildChatRequest(
  messages: readonly ChatMessage[],
  question: string,
  context?: RetrievalContext,
  requestId = crypto.randomUUID(),
): ChatRequestPayload {
  return {
    requestId,
    message: question,
    conversation: buildConversationHistory(messages),
    ...(context ? { context } : {}),
  };
}

export function buildConversationSummary(
  messages: readonly ChatMessage[],
  maximumCharacters = 4000,
): string {
  const summary = messages
    .map(
      (message) =>
        `${message.sender === "user" ? "Visitor" : "Solvevare"}: ${message.text}`,
    )
    .join("\n");
  return summary.slice(-maximumCharacters);
}

export function buildLeadSubmission(
  input: {
    idempotencyKey: string;
    need: string;
    name?: string;
    business: string;
    interestedService?: string;
    conversationSummary?: string;
    contact: string;
    website?: string;
  },
): LeadSubmissionPayload {
  return {
    idempotencyKey: input.idempotencyKey,
    need: input.need,
    ...(input.name ? { name: input.name } : {}),
    business: input.business,
    ...(input.interestedService
      ? { interestedService: input.interestedService }
      : {}),
    ...(input.conversationSummary
      ? { conversationSummary: input.conversationSummary }
      : {}),
    contact: input.contact,
    website: input.website ?? "",
  };
}

export async function submitLead(
  payload: LeadSubmissionPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<{acknowledgement?: "accepted" | "failed" | "not_applicable"}> {
  const response = await fetchImpl("/api/contact/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  });

  let result: { ok?: boolean; message?: string; acknowledgement?: "accepted" | "failed" | "not_applicable" } | null = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok || !result?.ok) {
    throw new Error(
      result?.message ??
        "We couldn’t send your message just now. Your details are still here; please try again.",
    );
  }
  return {acknowledgement:result.acknowledgement};
}
