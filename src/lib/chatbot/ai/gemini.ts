import "server-only";

import { GoogleGenAI } from "@google/genai";
import { AIProviderError } from "@/lib/chatbot/ai/errors";
import type {
  AIProvider,
  AIProviderRequest,
  AIProviderResponse,
} from "@/lib/chatbot/ai/types";

type GeminiInteractionUsage = {
  total_input_tokens?: number;
  total_output_tokens?: number;
  total_tokens?: number;
  total_cached_tokens?: number;
  total_thought_tokens?: number;
};

type GeminiInteraction = {
  output_text?: string;
  status?: string;
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  model?: string;
  usage?: GeminiInteractionUsage;
};

type GeminiInteractionsClient = {
  create(
    params: Record<string, unknown>,
    options?: { timeout_ms?: number },
  ): Promise<GeminiInteraction>;
};

type GeminiProviderOptions = {
  apiKey: string;
  model: string;
  client?: GeminiInteractionsClient;
};

function getErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const status = (error as { status?: unknown }).status;
  if (typeof status === "number") return status;
  const statusCode = (error as { statusCode?: unknown }).statusCode;
  return typeof statusCode === "number" ? statusCode : undefined;
}

function getErrorName(error: unknown): string {
  if (error instanceof Error) return error.name;
  if (
    error &&
    typeof error === "object" &&
    "name" in error &&
    typeof error.name === "string"
  ) {
    return error.name;
  }
  return "";
}

function mapProviderError(error: unknown): AIProviderError {
  const status = getErrorStatus(error);
  const name = getErrorName(error);
  if (
    name === "AbortError" ||
    name === "TimeoutError" ||
    name === "ContinuationInterruptedError"
  ) {
    return new AIProviderError(
      "timeout",
      "The Gemini provider timed out.",
      { canReleaseBudget: false, cause: error },
    );
  }
  if (status === 429) {
    return new AIProviderError(
      "rate_limit",
      "The Gemini provider is currently rate-limited.",
      { canReleaseBudget: true, status, cause: error },
    );
  }
  if (status === 400) {
    return new AIProviderError(
      "invalid_request",
      "The Gemini provider rejected the request.",
      { canReleaseBudget: true, status, cause: error },
    );
  }
  if (status === 401 || status === 403) {
    return new AIProviderError(
      "authentication",
      "The Gemini provider credentials were rejected.",
      { canReleaseBudget: true, status, cause: error },
    );
  }
  return new AIProviderError(
    "provider_error",
    "The Gemini provider request failed.",
    { canReleaseBudget: false, status, cause: error },
  );
}

function toInteractionInput(
  messages: AIProviderRequest["messages"],
) {
  return messages
    .filter((message) => message.role !== "developer")
    .map((message) => ({
      type:
        message.role === "assistant"
          ? "model_output"
          : "user_input",
      content: [
        {
          type: "text",
          text: message.content,
        },
      ],
    }));
}

function responseText(interaction: GeminiInteraction): string | undefined {
  if (typeof interaction.output_text === "string") {
    return interaction.output_text;
  }

  if (!Array.isArray(interaction.steps)) return undefined;

  let lastUserInput = -1;
  for (let index = interaction.steps.length - 1; index >= 0; index -= 1) {
    if (interaction.steps[index]?.type === "user_input") {
      lastUserInput = index;
      break;
    }
  }

  const text = interaction.steps
    .slice(lastUserInput + 1)
    .filter((step) => step?.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .filter((part) => part?.type === "text" && typeof part.text === "string")
    .map((part) => part.text as string)
    .join("");

  return text || undefined;
}

export class GeminiProvider implements AIProvider {
  private readonly model: string;
  private readonly client: GeminiInteractionsClient;

  constructor(options: GeminiProviderOptions) {
    this.model = options.model;
    this.client =
      options.client ??
      (new GoogleGenAI({
        apiKey: options.apiKey,
        httpOptions: { retryOptions: { attempts: 1 } },
      }).interactions as unknown as GeminiInteractionsClient);
  }

  async generate(
    request: AIProviderRequest,
  ): Promise<AIProviderResponse> {
    const systemInstruction =
      request.messages.find(
        (message) => message.role === "developer",
      )?.content ?? "";

    let interaction: GeminiInteraction;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const timeoutMs = Math.min(request.timeoutMs, 12_000);
    try {
      interaction = await Promise.race([this.client.create(
        {
          model: this.model,
          system_instruction: systemInstruction,
          input: toInteractionInput(request.messages),
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: request.responseSchema.schema,
          },
          generation_config: {
            max_output_tokens: request.maxOutputTokens,
            thinking_level: "low",
          },
          automatic_continuation: false,
        },
        { timeout_ms: timeoutMs },
      ), new Promise<never>((_, reject) => {
        deadline = setTimeout(() => reject(new AIProviderError("timeout", "The Gemini provider timed out.", {canReleaseBudget:false})), timeoutMs);
      })]);
    } catch (error) {
      if (error instanceof AIProviderError) throw error;
      throw mapProviderError(error);
    } finally {
      clearTimeout(deadline);
    }

    const text = responseText(interaction);
    const usage = interaction.usage;
    const promptTokens = usage?.total_input_tokens;
    const completionTokens = usage?.total_output_tokens;
    const totalTokens = usage?.total_tokens;
    if (
      interaction.status !== "completed" ||
      typeof text !== "string" ||
      text.trim().length === 0 ||
      !usage ||
      typeof promptTokens !== "number" ||
      !Number.isSafeInteger(promptTokens) ||
      promptTokens < 0 ||
      typeof completionTokens !== "number" ||
      !Number.isSafeInteger(completionTokens) ||
      completionTokens < 0 ||
      typeof totalTokens !== "number" ||
      !Number.isSafeInteger(totalTokens) ||
      totalTokens < 0 ||
      (usage.total_cached_tokens !== undefined &&
        (!Number.isSafeInteger(usage.total_cached_tokens) ||
          usage.total_cached_tokens < 0)) ||
      (usage.total_thought_tokens !== undefined &&
        (!Number.isSafeInteger(usage.total_thought_tokens) ||
          usage.total_thought_tokens < 0)) ||
      (usage.total_cached_tokens !== undefined &&
        usage.total_cached_tokens > promptTokens)
    ) {
      console.warn("Gemini response incomplete: " + JSON.stringify({status:interaction.status,hasText:typeof text === "string" && text.trim().length > 0,promptTokens,completionTokens,totalTokens}));
      throw new AIProviderError(
        "invalid_response",
        "The Gemini provider response was incomplete.",
        { canReleaseBudget: false },
      );
    }

    return {
      text,
      model: interaction.model ?? this.model,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens,
        cachedTokens: usage.total_cached_tokens ?? 0,
        thoughtTokens: usage.total_thought_tokens ?? 0,
      },
    };
  }
}
