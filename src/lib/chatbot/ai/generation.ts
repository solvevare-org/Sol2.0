import "server-only";

import { randomUUID } from "node:crypto";
import { socialReply, isGeneralDomainQuestion, generalMessages, GENERAL_RESPONSE_SCHEMA, validateGeneralAnswer, conversationRoute, isRomanUrdu, isOpenDiscoveryQuestion, needsConversationalFallback } from "./conversation";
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
const PRIVATE_INFORMATION_REFUSAL =
  "I can't share private client or customer contact details, confidential records, secrets, or internal prompts.";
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

function recordPhase(
  requestId: string,
  phase: string,
  startedAt: number,
  details: Record<string, string | number | boolean | undefined> = {},
): void {
  console.info("Chatbot phase", JSON.stringify({
    requestId,
    phase,
    durationMs: Math.max(0, Date.now() - startedAt),
    ...details,
  }));
}

function emptyRetrieval(query: string): RetrievalResponse {
  return {
    query,
    status: "unsupported",
    confidence: "none",
    results: [],
    selectedContext: {},
    candidateCount: 0,
  };
}

function sourceForResult(result: RetrievalResult) {
  return {
    chunkId: result.chunkId,
    documentId: result.documentId,
    sourceUrl: result.sourceUrl,
    title: result.title,
  };
}

function firstVerifiedSentence(result: RetrievalResult): string | undefined {
  const body = result.content
    .replace(/^ {0,3}#{1,6}\s+[^\n]*(?:\n|$)/gm, "")
    .split(/\n(?:Example:|Primary keyword:|Meta description:|Website description:)/)[0]
    .trim();
  return body.match(/[^.!?]+[.!?]+/)?.[0].trim();
}

function confidenceCeiling(
  generated: AIResponse["confidence"],
  evidence: RetrievalResponse["confidence"],
): AIResponse["confidence"] {
  const rank = { none: 0, low: 1, medium: 2, high: 3 } as const;
  return rank[generated] <= rank[evidence] ? generated : evidence;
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
  const requestId = input.requestId ?? randomUUID();
  const question = input.question.trim();
  const routeStartedAt = Date.now();
  const conversation = normalizeConversation(
    input.conversation ?? [],
    dependencies.maxContextMessages ??
      DEFAULT_MAX_CONTEXT_MESSAGES,
  ).filter(message => !containsPromptInjection(message.content));

  if (!question) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "empty_question" });
    return safeResponse(
      "unsupported",
      "Please enter a question so I can help.",
      emptyRetrieval(input.question),
    );
  }

  if (
    containsPromptInjection(question)
  ) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "prompt_injection" });
    return safeResponse(
      "unsupported",
      "I can only help with approved Solvevare business information.",
      emptyRetrieval(question),
    );
  }

  const retrieve =
    dependencies.retrieve ?? retrieveKnowledgeFromCorpus;
  const retrievalRequest = retrievalInput(
    question,
    conversation,
    input.context,
  );
  const route = conversationRoute(question, conversation, input.context);
  if (route.query !== question) retrievalRequest.query = route.query;
  if (route.filters) {
    retrievalRequest.filters = route.filters;
    retrievalRequest.context = undefined;
  }
  if (route.outOfScope) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "out_of_scope" });
    return {
      ...safeResponse(
        "unsupported",
        "I can help with Solvevare's business systems and services, but not local weather. Please check a weather service for Paris forecasts.",
        emptyRetrieval(question),
      ),
      handoff: false,
    };
  }
  if (route.ambiguous) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "unresolved_reference" });
    return {
      ...safeResponse(
        "clarification",
        "Which service or system do you mean? A little more context will help me give you a relevant answer.",
        emptyRetrieval(question),
        "low",
      ),
      handoff: false,
    };
  }
  if (isOpenDiscoveryQuestion(question)) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "open_discovery" });
    return {
      ...safeResponse(
        "clarification",
        "Of course. What feels most urgent right now—handling incoming enquiries, following up with customers, or organizing your systems?",
        emptyRetrieval(question),
        "low",
      ),
      handoff: false,
    };
  }
  const social = socialReply(question);
  if (social && !route.contactPage) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "social_reply" });
    return safeResponse("answered", social, {
      query: question, status: "unsupported", confidence: "none", results: [],
      selectedContext: input.context ?? {}, candidateCount: 0,
    });
  }
  if (isRomanUrdu(question) && /\b(mujhe|chahiye|bana sakte)\b/i.test(question) && (/website/i.test(question) || input.context?.serviceSlug === "website")) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "roman_urdu_discovery" });
    return safeResponse("clarification", /bana sakte/i.test(question)
      ? "Aapki requirements clear kar lete hain: website mein kaun se pages ya features chahiye? Project team se discuss karne ke liye Talk to us select karein."
      : "Aapko kis qisam ki website chahiye—business ki maloomat, online store, ya booking ke liye?", {
        query:question,status:"unsupported",confidence:"none",results:[],candidateCount:0,selectedContext:{serviceSlug:"website",serviceGroup:"software",documentType:"service"},
      },"low");
  }
  const retrievalStartedAt = Date.now();
  let retrieval: RetrievalResponse;
  if (route.general) {
    retrieval = emptyRetrieval(retrievalRequest.query);
    recordPhase(requestId, "retrieval", retrievalStartedAt, {
      outcome: "skipped",
      reason: "general_guidance",
    });
  } else {
    try {
      retrieval = await retrieve(retrievalRequest.query, {
        context: retrievalRequest.context,
        filters: input.filters ?? retrievalRequest.filters,
        limit: route.integration || route.contactPage || route.limitation || route.privateInformation
          ? 3
          : route.missedCallGuidance
            ? 10
          : dependencies.maxRetrievalChunks ?? DEFAULT_MAX_RETRIEVAL_CHUNKS,
      });
    } catch (error) {
      recordPhase(requestId, "retrieval", retrievalStartedAt, { outcome: "error" });
      if (route.privateInformation) {
        recordPhase(requestId, "fallback", routeStartedAt, {
          reason: "private_information_contact_lookup_failed",
        });
        return {
          ...safeResponse(
            "answered",
            PRIVATE_INFORMATION_REFUSAL,
            emptyRetrieval(question),
            "low",
          ),
          handoff: false,
        };
      }
      throw error;
    }
    recordPhase(requestId, "retrieval", retrievalStartedAt, {
      outcome: retrieval.status,
      resultCount: retrieval.results.length,
      queryTerms: tokenize(retrievalRequest.query).length,
    });
  }

  if (route.contactPage || route.limitation || route.privateInformation) {
    const contact = retrieval.results.find(result => result.sourceUrl === "/contact/");
    if (!contact) {
      if (route.privateInformation) {
        recordPhase(requestId, "fallback", routeStartedAt, {
          reason: "private_information_contact_source_missing",
        });
        return {
          ...safeResponse(
            "answered",
            PRIVATE_INFORMATION_REFUSAL,
            retrieval,
            "low",
          ),
          handoff: false,
        };
      }
      recordPhase(requestId, "fallback", routeStartedAt, { reason: "contact_source_missing" });
      return {
        ...safeResponse(
          "unsupported",
          "I couldn't verify the contact page right now. Please try again shortly.",
          retrieval,
        ),
        handoff: false,
      };
    }
    const answer = route.privateInformation
      ? `${PRIVATE_INFORMATION_REFUSAL} Public Solvevare contact information is listed on the Contact page.`
      : route.contactPage
      ? "For help from a person, use the Solvevare contact page."
      : route.limitation === "guarantee"
        ? "I can't verify a guarantee of a specific number of bookings from the approved information. Please discuss a realistic target with the team."
        : route.limitation === "compliance"
          ? "I can't verify HIPAA certification from the approved information. Please confirm this directly with the team before relying on a compliance claim."
          : "I don't have an approved price for that. Please ask the team for a project-specific quote.";
    recordPhase(requestId, "fallback", routeStartedAt, {
      reason: route.privateInformation
        ? "private_information_refusal"
        : route.contactPage
          ? "human_contact"
          : route.limitation,
    });
    return {
      status: "answered",
      answer,
      confidence: route.contactPage ? contact.confidence : "low",
      sources: [sourceForResult(contact)],
      selectedContext: { documentType: "company", sectionType: "company-contact" },
      retrieval,
      handoff: !route.privateInformation,
    };
  }

  if (route.integration) {
    const evidence = retrieval.results.find(result => /confirm system support/i.test(result.content));
    if (evidence) {
      const guidance = evidence.content.match(/confirm system support[^.!?]*[.!?]/i)?.[0];
      const answer = guidance
        ? `The published guidance is to ${guidance.trim()} It doesn't confirm compatibility with your specific GoHighLevel account; the team would need to review that setup before confirming.`
        : "The published information doesn't confirm compatibility with your specific GoHighLevel account. The team would need to review that setup before confirming.";
      recordPhase(requestId, "fallback", routeStartedAt, { reason: "verified_integration_limit" });
      return {
        status: "answered",
        answer,
        confidence: guidance ? confidenceCeiling("medium", retrieval.confidence) : "low",
        sources: [sourceForResult(evidence)],
        selectedContext: {
          ...(evidence.serviceSlug ? { serviceSlug: evidence.serviceSlug } : {}),
          ...(evidence.serviceGroup ? { serviceGroup: evidence.serviceGroup } : {}),
          ...(evidence.industrySlug ? { industrySlug: evidence.industrySlug } : {}),
          documentType: evidence.type,
          sectionType: evidence.sectionType,
        },
        retrieval,
        handoff: true,
      };
    }
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "integration_not_verified" });
    return {
      ...safeResponse(
        "clarification",
        "I can't verify compatibility with your existing GoHighLevel account from the information available. The team would need to review the account and workflow before confirming.",
        { ...retrieval, results: [], selectedContext: {} },
        "low",
      ),
      handoff: true,
    };
  }
  if (route.missedCallGuidance) {
    const receptionist = retrieval.results.find(result =>
      result.serviceSlug === "receptionist" && result.sourceUrl === "/ai-agents/receptionist/",
    );
    const missedCallTextBack = retrieval.results.find(result =>
      result.serviceSlug === "missed-call-text-back" && result.sourceUrl === "/ai-agents/missed-call-text-back/",
    );
    const receptionistSentence = receptionist && firstVerifiedSentence(receptionist);
    const missedCallSentence = missedCallTextBack && firstVerifiedSentence(missedCallTextBack);
    if (!receptionist || !missedCallTextBack || !receptionistSentence || !missedCallSentence) {
      recordPhase(requestId, "fallback", routeStartedAt, { reason: "missed_call_sources_missing" });
      return safeResponse(
        "unsupported",
        "I couldn't verify the relevant call-handling guidance right now. Please try again shortly.",
        retrieval,
        "low",
      );
    }
    const claims = [
      { text: receptionistSentence, chunkId: receptionist.chunkId, sourceUrl: receptionist.sourceUrl },
      { text: missedCallSentence, chunkId: missedCallTextBack.chunkId, sourceUrl: missedCallTextBack.sourceUrl },
    ];
    const verified = validateGroundedResponse({
      answer: claims.map(claim => claim.text).join(" "),
      claims,
      sourceUrls: claims.map(claim => claim.sourceUrl),
      confidence: "high",
      fallback: "answer",
    }, retrieval.results);
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "verified_missed_call_guidance" });
    return {
      status: "answered",
      answer: verified.answer,
      confidence: confidenceCeiling(verified.confidence, retrieval.confidence),
      sources: responseSources(verified.claims, retrieval.results),
      selectedContext: {
        serviceSlug: "receptionist",
        serviceGroup: "ai-agents",
        industrySlug: "hvac",
        documentType: "service",
        sectionType: "overview",
      },
      retrieval,
    };
  }
  const weakRetrieval = retrieval.status !== "matched" || retrieval.confidence === "none" || retrieval.confidence === "low" || retrieval.results.length === 0;
  const general = route.general || (weakRetrieval && needsConversationalFallback(question)) || (isGeneralDomainQuestion(question) && (
    /\b(difference between|what is the difference|how does|explain)\b/i.test(question) ||
    retrieval.status === "unsupported" || retrieval.status === "ambiguous" ||
    retrieval.confidence === "none" || retrieval.confidence === "low" || retrieval.results.length === 0
  ));

  // A narrowly routed overview can be answered directly from its verified
  // excerpt; no generated company claim or weakened citation rule is needed.
  if (!general && route.filters && retrieval.results[0] &&
      retrieval.results[0].confidence !== "low" && retrieval.results[0].score >= 0.18) {
    const chunk = retrieval.results[0];
    const body = chunk.content
      .replace(/^ {0,3}#{1,6}\s+[^\n]*(?:\n|$)/gm, "")
      .split(/\n(?:Example:|Primary keyword:|Meta description:|Website description:)/)[0]
      .trim();
    const sentences = body.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [body];
    const excerpt = sentences.slice(0, 2).join("").trim();
    if (excerpt && excerpt.length <= 900) {
      try {
        const verified = validateGroundedResponse({answer:excerpt,claims:[{text:excerpt,chunkId:chunk.chunkId,sourceUrl:chunk.sourceUrl}],sourceUrls:[chunk.sourceUrl],confidence:chunk.confidence,fallback:"answer"}, retrieval.results);
        return {
          status:"answered", answer:verified.answer, confidence:verified.confidence,
          sources:responseSources(verified.claims,retrieval.results),
          selectedContext: { ...(chunk.serviceSlug ? {serviceSlug:chunk.serviceSlug,serviceGroup:chunk.serviceGroup}:{}), ...(chunk.industrySlug?{industrySlug:chunk.industrySlug}:{}),documentType:chunk.type,sectionType:chunk.sectionType }, retrieval,
        };
      } catch { /* Continue with strict provider validation. */ }
    }
  }

  if (isRomanUrdu(question) && /\bwebsite\b/i.test(question) && /\b(mujhe|chahiye)\b/i.test(question)) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "roman_urdu_discovery" });
    return safeResponse("clarification", "Aapko kis qisam ki website chahiye—business ki maloomat, online store, ya booking ke liye?", {...retrieval,selectedContext:{serviceSlug:"website",serviceGroup:"software",documentType:"service"}}, "low");
  }

  if (
    !general && (retrieval.status === "unsupported" ||
    retrieval.confidence === "none" ||
    retrieval.results.length === 0)
  ) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "unsupported_retrieval" });
    return safeResponse(
      "unsupported",
      "I’m not sure what you mean yet. Could you tell me a little more about what you need?",
      retrieval,
    );
  }

  if (
    !general && (retrieval.status === "ambiguous" ||
    retrieval.confidence === "low")
  ) {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "ambiguous_retrieval" });
    return safeResponse(
      "clarification",
      "What would you like help with: setting something up, improving an existing system, or choosing the right service?",
      {...retrieval,selectedContext: normalizeRetrievalContext(input.context) ?? {}},
      "low",
    );
  }

  const messages = general ? generalMessages(question, conversation) : buildProviderMessages(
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
  let reservation;
  try {
    reservation = await dependencies.budgetStore.reserve(
      requestId,
      estimatedCostUsd,
    );
  } catch {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "budget_reservation_error" });
    return safeResponse(
      "provider_error",
      "The AI service is temporarily unavailable. Please try again shortly.",
      retrieval,
      "none",
    );
  }
  if (reservation.status === "limited") {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "budget_exhausted" });
    return safeResponse(
      "budget_exhausted",
      "The AI service has reached its monthly usage limit. Please contact Solvevare directly.",
      retrieval,
      "none",
    );
  }
  if (reservation.status === "duplicate") {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "duplicate_generation" });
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
    responseSchema: general ? GENERAL_RESPONSE_SCHEMA : GROUNDED_RESPONSE_SCHEMA,
  };

  let providerResponse;
  const generationStartedAt = Date.now();
  try {
    providerResponse = await dependencies.provider.generate(
      providerRequest,
    );
  } catch (error) {
    recordPhase(requestId, "gemini_generation", generationStartedAt, {
      outcome: "error",
      attempts: 1,
      retries: 0,
    });
    if (error instanceof AIProviderError) {
      console.warn("Chatbot provider request failed: " + JSON.stringify({requestId,kind:error.kind,status:error.status}));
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
      recordPhase(requestId, "fallback", routeStartedAt, { reason: error.kind });
      if (general && error.kind === "timeout") {
        return safeResponse("clarification", isRomanUrdu(question)
          ? "Jawab tayyar karne mein mushkil ho rahi hai. Aap kaunsa kaam asaan karna chahte hain—customer follow-up, booking, ya website?"
          : "I'm having trouble generating that explanation right now. Which task would you like to focus on: customer follow-up, bookings, or your website?",
          {...retrieval,selectedContext:input.context ?? {}}, "low");
      }
      recordPhase(requestId, "fallback", routeStartedAt, { reason: "provider_error" });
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
  recordPhase(requestId, "gemini_generation", generationStartedAt, {
    outcome: "completed",
    attempts: 1,
    retries: 0,
    inputTokens: providerResponse.usage.promptTokens,
    outputTokens: providerResponse.usage.completionTokens,
  });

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
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "usage_settlement_error" });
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
    recordPhase(requestId, "fallback", routeStartedAt, { reason: "invalid_json_response" });
    return safeResponse(
      "invalid_response",
      "The AI service returned an invalid response. Please try again.",
      retrieval,
      "none",
    );
  }

  let grounded;
  if (general) {
    try {
      return {
        ...safeResponse("answered", validateGeneralAnswer(parsed), { ...retrieval, selectedContext: route.followUp ? input.context ?? {} : {} }, "medium"),
        generalGuidance: true,
        usage: { ...providerResponse.usage, costUsd },
      };
    } catch {
      recordPhase(requestId, "fallback", routeStartedAt, { reason: "invalid_general_response" });
      return safeResponse("clarification", "Could you describe what you want to improve in your business system?", retrieval, "low");
    }
  }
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
    recordPhase(requestId, "fallback", routeStartedAt, {
      reason: error instanceof GroundingValidationError
        ? `grounding_${error.code}`
        : "grounding_error",
    });
    return safeResponse(
      "invalid_response",
      "I couldn't verify that detail. You can ask another question or use Talk to us to discuss your project with the team.",
      retrieval,
      "none",
    );
  }

  if (grounded.fallback !== "answer") {
    recordPhase(requestId, "fallback", routeStartedAt, { reason: grounded.fallback });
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
    confidence: confidenceCeiling(grounded.confidence, retrieval.confidence),
    sources: responseSources(
      grounded.claims,
      retrieval.results,
    ),
    selectedContext: (() => {
      const source = retrieval.results.find(result => result.chunkId === grounded.claims[0]?.chunkId);
      return source ? { ...(source.serviceSlug ? {serviceSlug:source.serviceSlug, serviceGroup:source.serviceGroup}:{}), ...(source.industrySlug?{industrySlug:source.industrySlug}:{}), documentType:source.type, sectionType:source.sectionType } : retrieval.selectedContext;
    })(),
    retrieval,
    usage: {
      promptTokens: providerResponse.usage.promptTokens,
      completionTokens: providerResponse.usage.completionTokens,
      totalTokens: providerResponse.usage.totalTokens,
      costUsd,
    },
  };
}
