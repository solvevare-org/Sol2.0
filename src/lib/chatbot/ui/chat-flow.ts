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
  location?: string;
  interestedService?: string;
  conversationSummary?: string;
  contact: string;
  website: string;
};

export type LeadSubmissionResult = {
  acknowledgement?: "accepted" | "failed" | "not_applicable";
  crmSync?: "created" | "updated" | "disabled" | "failed";
  teamNotification?: "accepted" | "failed" | "unknown";
};

export class LeadSubmissionError extends Error {
  constructor(
    message: string,
    readonly code: string | undefined,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "LeadSubmissionError";
  }
}

type LeadSubmissionResponse = LeadSubmissionResult & {
  ok?: boolean;
  message?: string;
  code?: string;
};

export function describeLeadOutcome(result: LeadSubmissionResult): string {
  const teamStatus = result.teamNotification ?? "unknown";
  const teamMessage =
    teamStatus === "accepted"
      ? "The team notification was accepted by the mail server."
      : teamStatus === "failed"
        ? "The team notification was not accepted."
        : "The team notification delivery could not be confirmed.";
  const acknowledgementMessage =
    result.acknowledgement === "accepted"
      ? "The confirmation email was accepted by the mail server."
      : result.acknowledgement === "failed"
        ? "The confirmation email could not be confirmed."
        : undefined;
  const crmMessage =
    result.crmSync === "created" || result.crmSync === "updated"
      ? "CRM sync completed."
      : result.crmSync === "disabled"
        ? "CRM sync is not enabled."
        : result.crmSync === "failed"
          ? "CRM sync could not be confirmed."
          : "CRM sync status is unknown.";

  return [
    "Your enquiry was accepted by the delivery system.",
    teamMessage,
    ...(acknowledgementMessage ? [acknowledgementMessage] : []),
    crmMessage,
  ].join(" ");
}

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
    location?: string;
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
    ...(input.location ? { location: input.location } : {}),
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
  parentSignal?: AbortSignal,
  timeoutMs = 45_000,
): Promise<LeadSubmissionResult> {
  let response: Response;
  try {
    response = await fetchImpl("/api/contact/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: parentSignal
        ? AbortSignal.any([parentSignal, AbortSignal.timeout(timeoutMs)])
        : AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new LeadSubmissionError(
      "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact the team directly if you need a status update.",
      "DELIVERY_UNCERTAIN",
      false,
    );
  }

  let result: LeadSubmissionResponse | null = null;
  try {
    const parsed: unknown = await response.json();
    if (parsed && typeof parsed === "object") {
      const candidate = parsed as Record<string, unknown>;
      const validStatus =
        candidate.acknowledgement === undefined ||
        ["accepted", "failed", "not_applicable"].includes(String(candidate.acknowledgement));
      const validCrm =
        candidate.crmSync === undefined ||
        ["created", "updated", "disabled", "failed"].includes(String(candidate.crmSync));
      const validTeam =
        candidate.teamNotification === undefined ||
        ["accepted", "failed", "unknown"].includes(String(candidate.teamNotification));
      if (validStatus && validCrm && validTeam) {
        result = candidate as LeadSubmissionResponse;
      }
    }
  } catch {
    result = null;
  }

  if (!response.ok || !result?.ok) {
    if (!result) {
      throw new LeadSubmissionError(
        "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact our team for a status update.",
        "DELIVERY_UNCERTAIN",
        false,
      );
    }
    const explicitRetry =
      result.code === "EMAIL_DELIVERY_FAILED" &&
      result.teamNotification === "failed";
    if (explicitRetry) {
      throw new LeadSubmissionError(
        "We couldn’t send your message just now. Your details are still here; please try again.",
        result.code,
        true,
      );
    }
    if (
      result.code === "DELIVERY_UNCERTAIN" ||
      result.code === "DUPLICATE_SUBMISSION" ||
      result.code === "SUBMISSION_UNAVAILABLE" ||
      result.code === "EMAIL_UNAVAILABLE" ||
      result.code === undefined
    ) {
      throw new LeadSubmissionError(
        result.code === "DELIVERY_UNCERTAIN" ||
        result.code === "DUPLICATE_SUBMISSION"
          ? "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact our team for a status update."
          : result.code === "EMAIL_UNAVAILABLE" || result.code === "SUBMISSION_UNAVAILABLE"
            ? "We couldn’t send your message just now. Your details are still here; please try again."
            : "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact our team for a status update.",
        result.code === undefined ? "DELIVERY_UNCERTAIN" : result.code,
        false,
      );
    }
    const controlledRetry = new Set([
      "INVALID_SUBMISSION",
      "ORIGIN_REJECTED",
      "RATE_LIMITED",
    ]);
    const recognized = controlledRetry.has(result.code) ||
      result.code === "EMAIL_DELIVERY_FAILED";
    if (!recognized) {
      throw new LeadSubmissionError(
        "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact our team for a status update.",
        "DELIVERY_UNCERTAIN",
        false,
      );
    }
    throw new LeadSubmissionError(
      result.message ?? "We couldn’t send your message just now. Your details are still here; please try again.",
      result.code,
      controlledRetry.has(result.code),
    );
  }
  if (
    typeof result.teamNotification !== "string" ||
    typeof result.crmSync !== "string"
  ) {
    throw new LeadSubmissionError(
      "We couldn't confirm whether your enquiry was delivered. Please don't submit it again; contact our team for a status update.",
      "DELIVERY_UNCERTAIN",
      false,
    );
  }
  return {
    acknowledgement: result.acknowledgement,
    crmSync: result.crmSync,
    teamNotification: result.teamNotification,
  };
}
