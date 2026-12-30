import "server-only";

import { randomUUID } from "node:crypto";
import { AIProviderError } from "@/lib/chatbot/ai/errors";
import {
  buildProviderMessages,
  containsPromptInjection,
  GroundingValidationError,
  GROUNDED_RESPONSE_SCHEMA,
  normalizeConversation,
  validateGroundedResponse,
} from "@/lib/chatbot/ai/prompt";
import {
  estimateRequestCost,
  settleUsage,
} from "@/lib/chatbot/ai/usage";
import type {
  AIGenerationDependencies,
  AIGenerationInput,
  AIProviderRequest,
  AIResponse,
  AIResponseStatus,
} from "@/lib/chatbot/ai/types";
import { tokenize } from "@/lib/chatbot/retrieval/keyword";
import { retrieveKnowledgeFromCorpus } from "@/lib/chatbot/retrieval/corpus";
import type {
  RetrievalContext,
  RetrievalFilters,
} from "@/lib/chatbot/retrieval/types";
import type {
  RetrievalResponse,
  RetrievalResult,
} from "@/lib/chatbot/retrieval/types";

const DEFAULT_MAX_CONTEXT_MESSAGES = 8;
const DEFAULT_MAX_RETRIEVAL_CHUNKS = 5;
const DEFAULT_MAX_OUTPUT_TOKENS = 500;
const DEFAULT_INPUT_USD_PER_MILLION = 0.25;
const DEFAULT_CACHED_INPUT_USD_PER_MILLION = 0.025;
const DEFAULT_OUTPUT_USD_PER_MILLION = 1.5;
const CONTEXT_REFERENCE_PATTERN =
  /\b(?:it|its|they|them|this|that|these|those)\b/i;
const CONTINUATION_PATTERN =
  /^\s*(?:and\b|also\b|what about\b|how about\b)/i;
const SERVICE_SCOPE_FOLLOW_UP_PATTERN =
  /^\s*(?:what does (?:it|this|that) (?:include|involve|cover)\b|can you explain (?:more|that|this)?\b|what features (?:are )?included\b|what (?:is|are) included\b)/i;
const GENERIC_CONTEXT_TERMS = new Set([
  "business",
  "company",
  "help",
  "include",
  "included",
  "includes",
  "service",
  "solvevare",
]);

function normalizeRetrievalContext(
  context?: RetrievalContext,
): RetrievalContext | undefined {
  const normalizeSlug = (value?: string) => {
    const slug = value?.trim().toLowerCase();
    return slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
      ? slug
      : undefined;
  };
  const serviceSlug = normalizeSlug(context?.serviceSlug);
  const serviceGroup = normalizeSlug(context?.serviceGroup);
  const industrySlug = normalizeSlug(context?.industrySlug);

  if (!serviceSlug && !industrySlug) return undefined;

  return {
    ...(serviceSlug ? { serviceSlug } : {}),
    ...(serviceSlug && serviceGroup ? { serviceGroup } : {}),
    ...(industrySlug ? { industrySlug } : {}),
  };
}

function isContextualFollowUp(
  question: string,
  conversation: readonly { role: string; content: string }[],
): boolean {
  if (conversation.length === 0) return false;
  if (
    CONTEXT_REFERENCE_PATTERN.test(question) ||
    CONTINUATION_PATTERN.test(question) ||
    SERVICE_SCOPE_FOLLOW_UP_PATTERN.test(question)
  ) {
    return true;
  }

  const questionTerms = new Set(
    tokenize(question).filter(
      (term) =>
        term.length >= 5 && !GENERIC_CONTEXT_TERMS.has(term),
    ),
  );
  if (questionTerms.size === 0) return false;

  return conversation.slice(-4).some((message) =>
    tokenize(message.content).some((term) => questionTerms.has(term)),
  );
}

function retrievalInput(
  question: string,
  conversation: readonly { role: string; content: string }[],
  context?: RetrievalContext,
): {
  query: string;
  context?: RetrievalContext;
  filters?: RetrievalFilters;
} {
  const normalizedContext = normalizeRetrievalContext(context);
  const followUp = isContextualFollowUp(question, conversation);
  const useContext = conversation.length === 0 || followUp;
  const retrievalContext = useContext ? normalizedContext : undefined;
  const serviceScopeFollowUp =
    SERVICE_SCOPE_FOLLOW_UP_PATTERN.test(question) &&
    Boolean(
      retrievalContext?.serviceSlug &&
        retrievalContext.serviceGroup,
    );
  const needsHistory =
    CONTEXT_REFERENCE_PATTERN.test(question) ||
    CONTINUATION_PATTERN.test(question) ||
    SERVICE_SCOPE_FOLLOW_UP_PATTERN.test(question);

  if (!needsHistory) {
    return {
      query: question,
      ...(retrievalContext ? { context: retrievalContext } : {}),
    };
  }

  if (serviceScopeFollowUp && retrievalContext?.serviceSlug) {
    return {
      query: [
        question,
        retrievalContext.serviceSlug.replace(/-/g, " "),
        "service features",
      ]
        .join(" ")
        .slice(0, 2_600),
      context: retrievalContext,
      filters: {
        serviceSlug: retrievalContext.serviceSlug,
        serviceGroup: retrievalContext.serviceGroup,
        ...(retrievalContext.industrySlug
          ? {
              industrySlug: retrievalContext.industrySlug,
              documentType: "industry",
            }
          : { documentType: "service" }),
      },
    };
  }

  const recentUserMessages = conversation
    .filter((message) => message.role === "user")
    .slice(-1)
    .map((message) => message.content.trim().slice(-300))
    .filter(Boolean);
  const contextHints =
    recentUserMessages.length === 0
      ? [
          retrievalContext?.serviceSlug,
          retrievalContext?.industrySlug,
        ].filter((value): value is string => Boolean(value))
      : [];

  return {
    query: [
      question,
      ...recentUserMessages,
      ...contextHints,
    ]
      .join(" ")
      .slice(0, 2_600),
    ...(retrievalContext ? { context: retrievalContext } : {}),
  };
}

function safeResponse(
  status: AIResponseStatus,
  answer: string,
  retrieval: RetrievalResponse,
  confidence: AIResponse["confidence"] = "none",
): AIResponse {
  return {
    status,
    answer,
    confidence,
    sources: [],
    selectedContext: retrieval.selectedContext,
    retrieval,
  };
}

function responseSources(
  claims: readonly { chunkId: string; sourceUrl: string }[],
  results: readonly RetrievalResult[],
) {
  const byChunkId = new Map(
    results.map((result) => [result.chunkId, result]),
  );
  const seenUrls = new Set<string>();
  return claims.flatMap((claim) => {
    const result = byChunkId.get(claim.chunkId);
    if (
      !result ||
      result.sourceUrl !== claim.sourceUrl ||
      seenUrls.has(claim.sourceUrl)
    ) {
      return [];
    }
    seenUrls.add(claim.sourceUrl);
    return result
      ? [
          {
            chunkId: result.chunkId,
            documentId: result.documentId,
            sourceUrl: result.sourceUrl,
            title: result.title,
          },
        ]
      : [];
  });
}

function providerStatus(error: AIProviderError): AIResponseStatus {
  if (error.kind === "timeout") return "provider_timeout";
  if (error.kind === "rate_limit") return "provider_rate_limited";
  if (
    error.kind === "authentication" ||
    error.kind === "invalid_request" ||
    error.kind === "provider_error" ||
    error.kind === "invalid_response"
  ) {
    return "provider_error";
  }
  return "provider_error";
}

export async function generateAIResponse(
  input: AIGenerationInput,
  dependencies: AIGenerationDependencies,
): Promise<AIResponse> {
  const question = input.question.trim();
  const conversation = normalizeConversation(
    input.conversation ?? [],
    dependencies.maxContextMessages ??
      DEFAULT_MAX_CONTEXT_MESSAGES,
  );

  if (!question) {
    return safeResponse(
      "unsupported",
      "Please enter a question so I can help.",
      {
        query: input.question,
        status: "unsupported",
        confidence: "none",
        results: [],
        selectedContext: {},
        candidateCount: 0,
      },
    );
  }

  if (
    containsPromptInjection(question) ||
    conversation.some((message) =>
      containsPromptInjection(message.content),
    )
  ) {
    return safeResponse(
      "unsupported",
      "I can only help with approved Solvevare business information.",
      {
        query: question,
        status: "unsupported",
        confidence: "none",
        results: [],
        selectedContext: {},
        candidateCount: 0,
      },
    );
  }

  const retrieve =
    dependencies.retrieve ?? retrieveKnowledgeFromCorpus;
  const retrievalRequest = retrievalInput(
    question,
    conversation,
    input.context,
  );
  const retrieval = await retrieve(retrievalRequest.query, {
    context: retrievalRequest.context,
    filters: input.filters ?? retrievalRequest.filters,
    limit:
      dependencies.maxRetrievalChunks ??
      DEFAULT_MAX_RETRIEVAL_CHUNKS,
  });

  if (
    retrieval.status === "unsupported" ||
    retrieval.confidence === "none" ||
    retrieval.results.length === 0
  ) {
    return safeResponse(
      "unsupported",
      "I could not find approved information for that question. Please ask about a Solvevare service, industry, or company detail.",
      retrieval,
    );
  }

  if (
    retrieval.status === "ambiguous" ||
    retrieval.confidence === "low"
  ) {
    return safeResponse(
      "clarification",
      "I found several possible matches. Could you clarify which Solvevare service or industry you mean?",
      retrieval,
      "low",
    );
  }

  const messages = buildProviderMessages(
    question,
    conversation,
    retrieval.results,
  );
  const promptText = messages
    .map((message) => message.content)
    .join("\n");
  const maxOutputTokens =
    dependencies.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
  const pricing = {
    inputUsdPerMillion:
      dependencies.inputUsdPerMillion ??
      DEFAULT_INPUT_USD_PER_MILLION,
    cachedInputUsdPerMillion:
      dependencies.cachedInputUsdPerMillion ??
      DEFAULT_CACHED_INPUT_USD_PER_MILLION,
    outputUsdPerMillion:
      dependencies.outputUsdPerMillion ??
      DEFAULT_OUTPUT_USD_PER_MILLION,
  };
  const estimatedCostUsd = estimateRequestCost(
    promptText,
    maxOutputTokens,
    pricing,
    messages.length,
  );
  const requestId = input.requestId ?? randomUUID();

  let reservation;
  try {
    reservation = await dependencies.budgetStore.reserve(
      requestId,
      estimatedCostUsd,
    );
  } catch {
    return safeResponse(
      "provider_error",
      "The AI service is temporarily unavailable. Please try again shortly.",
      retrieval,
      "none",
    );
  }
  if (reservation.status === "limited") {
    return safeResponse(
      "budget_exhausted",
      "The AI service has reached its monthly usage limit. Please contact Solvevare directly.",
      retrieval,
      "none",
    );
  }
  if (reservation.status === "duplicate") {
    return safeResponse(
      "provider_error",
      "This request is already being processed. Please wait and try again.",
      retrieval,
      "none",
    );
  }

  const providerRequest: AIProviderRequest = {
    messages,
    maxOutputTokens,
    timeoutMs: dependencies.timeoutMs ?? 15_000,
    responseSchema: GROUNDED_RESPONSE_SCHEMA,
  };

  let providerResponse;
  try {
    providerResponse = await dependencies.provider.generate(
      providerRequest,
    );
  } catch (error) {
    if (error instanceof AIProviderError) {
      if (error.canReleaseBudget) {
        try {
          await dependencies.budgetStore.release(
            requestId,
            reservation.monthKey,
          );
        } catch {
          // The reservation remains in place to prevent overspending.
        }
      }
      const answer =
        error.kind === "timeout"
          ? "The AI service timed out. Please try again."
          : error.kind === "rate_limit"
            ? "The AI service is temporarily busy. Please try again shortly."
            : "The AI service is temporarily unavailable. Please try again shortly.";
      return safeResponse(
        providerStatus(error),
        answer,
        retrieval,
        "none",
      );
    }
    return safeResponse(
      "provider_error",
      "The AI service is temporarily unavailable. Please try again shortly.",
      retrieval,
      "none",
    );
  }

  let costUsd;
  try {
    costUsd = await settleUsage(
      dependencies.budgetStore,
      requestId,
      providerResponse.usage,
      pricing,
      reservation.monthKey,
    );
  } catch {
    return safeResponse(
      "provider_error",
      "The AI service could not record usage safely. Please try again shortly.",
      retrieval,
      "none",
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(providerResponse.text);
  } catch {
    return safeResponse(
      "invalid_response",
      "The AI service returned an invalid response. Please try again.",
      retrieval,
      "none",
    );
  }

  let grounded;
  try {
    grounded = validateGroundedResponse(
      parsed,
      retrieval.results,
    );
  } catch (error) {
    console.warn("Chatbot grounding validation rejected a response.", {
      requestId,
      code:
        error instanceof GroundingValidationError
          ? error.code
          : "unexpected_validator_error",
    });
    return safeResponse(
      "invalid_response",
      "The AI service returned an unsupported response. Please try again.",
      retrieval,
      "none",
    );
  }

  if (grounded.fallback !== "answer") {
    return {
      status:
        grounded.fallback === "ask_clarification"
          ? "clarification"
          : "unsupported",
      answer:
        grounded.fallback === "ask_clarification"
          ? "Could you clarify which Solvevare service or detail you mean?"
          : "I could not verify an answer from approved Solvevare information. Please contact Solvevare for help.",
      confidence: grounded.confidence,
      sources: [],
      selectedContext: retrieval.selectedContext,
      retrieval,
      usage: {
        promptTokens: providerResponse.usage.promptTokens,
        completionTokens:
          providerResponse.usage.completionTokens,
        totalTokens: providerResponse.usage.totalTokens,
        costUsd,
      },
    };
  }

  return {
    status: "answered",
    answer: grounded.answer,
    confidence: grounded.confidence,
    sources: responseSources(
      grounded.claims,
      retrieval.results,
    ),
    selectedContext: retrieval.selectedContext,
    retrieval,
    usage: {
      promptTokens: providerResponse.usage.promptTokens,
      completionTokens: providerResponse.usage.completionTokens,
      totalTokens: providerResponse.usage.totalTokens,
      costUsd,
    },
  };
}
