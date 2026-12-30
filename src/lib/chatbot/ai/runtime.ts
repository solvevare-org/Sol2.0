import "server-only";

import { UpstashBudgetStore } from "@/lib/chatbot/ai/budget";
import { getAIConfig } from "@/lib/chatbot/ai/config";
import {
  generateAIResponse,
} from "@/lib/chatbot/ai/generation";
import { GeminiProvider } from "@/lib/chatbot/ai/gemini";
import type {
  AIGenerationInput,
  AIResponse,
} from "@/lib/chatbot/ai/types";

export function createAIGenerationDependencies(
  environment: NodeJS.ProcessEnv = process.env,
) {
  const config = getAIConfig(environment);
  return {
    provider: new GeminiProvider({
      apiKey: config.apiKey,
      model: config.model,
    }),
    budgetStore: UpstashBudgetStore.fromEnvironment(
      config.monthlyBudgetUsd,
      environment,
    ),
    maxContextMessages: config.maxContextMessages,
    maxRetrievalChunks: config.maxRetrievalChunks,
    maxOutputTokens: config.maxOutputTokens,
    timeoutMs: config.timeoutMs,
    inputUsdPerMillion: config.inputUsdPerMillion,
    cachedInputUsdPerMillion:
      config.cachedInputUsdPerMillion,
    outputUsdPerMillion: config.outputUsdPerMillion,
  };
}

export async function generateAIResponseFromCorpus(
  input: AIGenerationInput,
  environment: NodeJS.ProcessEnv = process.env,
): Promise<AIResponse> {
  return generateAIResponse(
    input,
    createAIGenerationDependencies(environment),
  );
}
