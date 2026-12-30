import type { AIProviderErrorKind } from "@/lib/chatbot/ai/types";

export class AIProviderError extends Error {
  readonly kind: AIProviderErrorKind;
  readonly canReleaseBudget: boolean;
  readonly status?: number;

  constructor(
    kind: AIProviderErrorKind,
    message: string,
    options: {
      canReleaseBudget?: boolean;
      status?: number;
      cause?: unknown;
    } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "AIProviderError";
    this.kind = kind;
    this.canReleaseBudget = options.canReleaseBudget ?? false;
    this.status = options.status;
  }
}
