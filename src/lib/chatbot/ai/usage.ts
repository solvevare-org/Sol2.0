import type {
  AIProviderUsage,
  AIUsageBudgetStore,
} from "@/lib/chatbot/ai/types";

export type Pricing = {
  inputUsdPerMillion: number;
  cachedInputUsdPerMillion: number;
  outputUsdPerMillion: number;
};

export const MAX_PROVIDER_INPUT_BYTES = 64 * 1024;

const INPUT_TOKENS_PER_BYTE_RESERVE = 2;
const MESSAGE_OVERHEAD_TOKENS = 128;
const THINKING_TOKEN_RESERVE_MULTIPLIER = 1;

export function calculateUsageCost(
  usage: AIProviderUsage,
  pricing: Pricing,
): number {
  const promptTokens = validateTokenCount(
    usage.promptTokens,
    "prompt",
  );
  const cachedTokens = validateTokenCount(
    usage.cachedTokens ?? 0,
    "cached",
  );
  const completionTokens = validateTokenCount(
    usage.completionTokens,
    "completion",
  );
  const thoughtTokens = validateTokenCount(
    usage.thoughtTokens ?? 0,
    "thought",
  );
  if (cachedTokens > promptTokens) {
    throw new Error("Cached token usage exceeds prompt token usage.");
  }
  const uncachedTokens = promptTokens - cachedTokens;
  const outputTokens = completionTokens + thoughtTokens;

  return (
    (uncachedTokens * pricing.inputUsdPerMillion +
      cachedTokens * pricing.cachedInputUsdPerMillion +
      outputTokens * pricing.outputUsdPerMillion) /
    1_000_000
  );
}

function validateTokenCount(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Gemini reported invalid ${label} token usage.`);
  }
  return value;
}

export function estimateRequestCost(
  promptText: string,
  maxOutputTokens: number,
  pricing: Pricing,
  messageCount = 1,
): number {
  const inputBytes = new TextEncoder().encode(promptText).byteLength;
  if (
    inputBytes > MAX_PROVIDER_INPUT_BYTES ||
    !Number.isSafeInteger(maxOutputTokens) ||
    maxOutputTokens <= 0 ||
    !Number.isSafeInteger(messageCount) ||
    messageCount <= 0
  ) {
    throw new Error("AI request exceeds its configured token bounds.");
  }

  const reservedInputTokens =
    inputBytes * INPUT_TOKENS_PER_BYTE_RESERVE +
    messageCount * MESSAGE_OVERHEAD_TOKENS;
  const reservedOutputTokens =
    maxOutputTokens * (1 + THINKING_TOKEN_RESERVE_MULTIPLIER);
  return (
    (reservedInputTokens * pricing.inputUsdPerMillion +
      reservedOutputTokens * pricing.outputUsdPerMillion) /
    1_000_000
  );
}

export async function settleUsage(
  store: AIUsageBudgetStore,
  requestId: string,
  usage: AIProviderUsage,
  pricing: Pricing,
  monthKey?: string,
): Promise<number> {
  const costUsd = calculateUsageCost(usage, pricing);
  await store.settle(requestId, costUsd, monthKey);
  return costUsd;
}
