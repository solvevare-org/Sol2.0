import { randomUUID } from "node:crypto";
import {
  getClientAddress,
  hasTrustedOrigin,
  readJsonRequest,
} from "@/lib/http/request-security";
import { chatRequestSchema } from "@/lib/validation/chat";
import type {
  AIResponse,
  AIGenerationInput,
  BudgetReservation,
} from "@/lib/chatbot/ai/types";

const MAX_CHAT_BODY_BYTES = 32 * 1024;

type ChatHandlerDependencies = {
  generate: (input: AIGenerationInput) => Promise<AIResponse>;
  reserveChatRequest: (
    ipAddress: string,
    requestId: string,
  ) => Promise<BudgetReservation | "reserved" | "duplicate" | "limited">;
  createRequestId?: () => string;
};

type ChatApiResponseBody = {
  generalGuidance?: boolean;
  ok: boolean;
  status?: AIResponse["status"];
  answer?: string;
  confidence?: AIResponse["confidence"];
  sources?: AIResponse["sources"];
  selectedContext?: AIResponse["selectedContext"];
  handoff?: boolean;
  code?: string;
  message?: string;
};

function jsonResponse(
  status: number,
  body: ChatApiResponseBody,
): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function recordPhase(
  requestId: string,
  phase: string,
  startedAt: number,
  outcome: string,
): void {
  console.info("Chatbot phase", JSON.stringify({
    requestId,
    phase,
    durationMs: Math.max(0, Date.now() - startedAt),
    outcome,
  }));
}

function handoffFor(status: AIResponse["status"]): boolean {
  return status !== "answered" && status !== "clarification";
}

export async function handleChatRequest(
  request: Request,
  dependencies: ChatHandlerDependencies,
): Promise<Response> {
  if (!hasTrustedOrigin(request)) {
    return jsonResponse(403, {
      ok: false,
      code: "ORIGIN_REJECTED",
      message:
        "This request could not be verified. Please refresh the page and try again.",
    });
  }

  const requestResult = await readJsonRequest(
    request,
    MAX_CHAT_BODY_BYTES,
  );
  if (!requestResult.ok) {
    return jsonResponse(requestResult.status, {
      ok: false,
      code: requestResult.code,
      message: requestResult.message,
    });
  }

  const parsed = chatRequestSchema.safeParse(requestResult.payload);
  if (!parsed.success) {
    return jsonResponse(400, {
      ok: false,
      code: "INVALID_CHAT_REQUEST",
      message: "Please check your message and try again.",
    });
  }
  if (parsed.data.website) {
    return jsonResponse(400, {
      ok: false,
      code: "INVALID_CHAT_REQUEST",
      message: "Please check your message and try again.",
    });
  }

  const requestId =
    parsed.data.requestId ?? (dependencies.createRequestId ?? randomUUID)();
  let reservation;
  const reservationStartedAt = Date.now();
  try {
    reservation = await dependencies.reserveChatRequest(
      getClientAddress(request),
      requestId,
    );
  } catch {
    recordPhase(requestId, "chat_reservation", reservationStartedAt, "error");
    return jsonResponse(503, {
      ok: false,
      code: "CHAT_UNAVAILABLE",
      message:
        "The chat service is temporarily unavailable. Please try again shortly.",
    });
  }
  recordPhase(requestId, "chat_reservation", reservationStartedAt, "completed");

  if (
    reservation === "duplicate" ||
    (typeof reservation === "object" &&
      reservation.status === "duplicate")
  ) {
    return jsonResponse(409, {
      ok: false,
      code: "DUPLICATE_CHAT_REQUEST",
      message:
        "This message is already being processed. Please wait before retrying.",
    });
  }
  if (
    reservation === "limited" ||
    (typeof reservation === "object" &&
      reservation.status === "limited")
  ) {
    return jsonResponse(429, {
      ok: false,
      code: "RATE_LIMITED",
      message:
        "Please wait a little before sending another message.",
    });
  }

  let response: AIResponse;
  const generationStartedAt = Date.now();
  try {
    response = await dependencies.generate({
      question: parsed.data.message,
      conversation: parsed.data.conversation,
      context: parsed.data.context,
      requestId,
    });
  } catch {
    recordPhase(requestId, "api_generation", generationStartedAt, "error");
    return jsonResponse(503, {
      ok: false,
      code: "CHAT_UNAVAILABLE",
      message:
        "The chat service is temporarily unavailable. Please try again shortly.",
    });
  }
  recordPhase(requestId, "api_generation", generationStartedAt, response.status);

  return jsonResponse(200, {
    ok: true,
    status: response.status,
    answer: response.answer,
    ...(response.generalGuidance ? {generalGuidance:true}:{}),
    confidence: response.confidence,
    sources: response.sources,
    selectedContext: response.selectedContext,
    handoff: response.handoff ?? handoffFor(response.status),
  });
}
