import "server-only";

export type AIConfig = {
  provider: "gemini";
  apiKey: string;
  model: string;
  timeoutMs: number;
  maxOutputTokens: number;
  maxContextMessages: number;
  maxRetrievalChunks: number;
  monthlyBudgetUsd: number;
  inputUsdPerMillion: number;
  cachedInputUsdPerMillion: number;
  outputUsdPerMillion: number;
};

function readInteger(
  environment: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
): number {
  const raw = environment[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return parsed;
}

function readNumber(
  environment: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
): number {
  const raw = environment[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative number.`);
  }
  return parsed;
}

export function getAIConfig(
  environment: NodeJS.ProcessEnv = process.env,
): AIConfig {
  const provider = environment.AI_PROVIDER?.trim() || "gemini";
  if (provider !== "gemini") {
    throw new Error("AI_PROVIDER must be gemini.");
  }

  const apiKey = environment.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is required.");
  }

  const maxOutputTokens = readInteger(
    environment,
    "AI_MAX_OUTPUT_TOKENS",
    500,
  );
  if (maxOutputTokens > 8_192) {
    throw new Error("AI_MAX_OUTPUT_TOKENS cannot exceed 8192.");
  }

  return {
    provider,
    apiKey,
    model:
      environment.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite",
    timeoutMs: readInteger(environment, "GEMINI_TIMEOUT_MS", 15_000),
    maxOutputTokens,
    maxContextMessages: readInteger(
      environment,
      "AI_MAX_CONTEXT_MESSAGES",
      8,
    ),
    maxRetrievalChunks: readInteger(
      environment,
      "AI_MAX_RETRIEVAL_CHUNKS",
      5,
    ),
    monthlyBudgetUsd: readNumber(
      environment,
      "AI_MONTHLY_BUDGET_USD",
      15,
    ),
    inputUsdPerMillion: readNumber(
      environment,
      "AI_INPUT_USD_PER_MILLION",
      0.25,
    ),
    cachedInputUsdPerMillion: readNumber(
      environment,
      "AI_CACHED_INPUT_USD_PER_MILLION",
      0.025,
    ),
    outputUsdPerMillion: readNumber(
      environment,
      "AI_OUTPUT_USD_PER_MILLION",
      1.5,
    ),
  };
}
