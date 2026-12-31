import type {
  RetrievalContext,
  RetrievalFilters,
  RetrievalResponse,
} from "@/lib/chatbot/retrieval/types";

export type ConversationRole = "user" | "assistant";

export type ConversationMessage = {
  role: ConversationRole;
  content: string;
};

export type AIProviderUsage = {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cachedTokens?: number;
  thoughtTokens?: number;
};

export type AIProviderRequest = {
  messages: Array<{
    role: "developer" | "user" | "assistant";
    content: string;
  }>;
  maxOutputTokens: number;
  timeoutMs: number;
  responseSchema: {
    name: string;
    schema: Record<string, unknown>;
  };
};

export type AIProviderResponse = {
  text: string;
  model: string;
  usage: AIProviderUsage;
};

export type AIProvider = {
  generate(request: AIProviderRequest): Promise<AIProviderResponse>;
};

export type AIProviderErrorKind =
  | "authentication"
  | "invalid_request"
  | "rate_limit"
  | "timeout"
  | "provider_error"
  | "invalid_response";

export type BudgetReservation =
  | {
      status: "reserved";
      requestId: string;
      estimatedCostUsd: number;
      monthKey?: string;
    }
  | {
      status: "limited";
      requestId: string;
    }
  | {
      status: "duplicate";
      requestId: string;
    };

export type AIUsageBudgetStore = {
  reserve(
    requestId: string,
    maximumCostUsd: number,
  ): Promise<BudgetReservation>;
  settle(
    requestId: string,
    actualCostUsd: number,
    monthKey?: string,
  ): Promise<void>;
  release(requestId: string, monthKey?: string): Promise<void>;
};

export type AIGenerationInput = {
  question: string;
  conversation?: ConversationMessage[];
  context?: RetrievalContext;
  filters?: RetrievalFilters;
  requestId?: string;
};

export type AIResponseSource = {
  chunkId: string;
  documentId: string;
  sourceUrl: string;
  title: string;
};

export type AIResponseStatus =
  | "answered"
  | "unsupported"
  | "clarification"
  | "budget_exhausted"
  | "provider_error"
  | "provider_timeout"
  | "provider_rate_limited"
  | "invalid_response";

export type AIResponse = {
  generalGuidance?: boolean;
  handoff?: boolean;
  status: AIResponseStatus;
  answer: string;
  confidence: "high" | "medium" | "low" | "none";
  sources: AIResponseSource[];
  selectedContext: RetrievalContext;
  retrieval: RetrievalResponse;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    costUsd: number;
  };
};

export type AIGenerationDependencies = {
  provider: AIProvider;
  budgetStore: AIUsageBudgetStore;
  retrieve?: (
    query: string,
    options: {
      context?: RetrievalContext;
      filters?: RetrievalFilters;
      limit?: number;
      minScore?: number;
    },
  ) => Promise<RetrievalResponse>;
  maxContextMessages?: number;
  maxRetrievalChunks?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  inputUsdPerMillion?: number;
  cachedInputUsdPerMillion?: number;
  outputUsdPerMillion?: number;
};

export type GroundedModelResponse = {
  answer: string;
  claims: Array<{
    text: string;
    chunkId: string;
    sourceUrl: string;
  }>;
  sourceUrls: string[];
  confidence: "high" | "medium" | "low";
  fallback:
    | "answer"
    | "ask_clarification"
    | "handoff";
};
