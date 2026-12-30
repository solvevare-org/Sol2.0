import type {
  GHLConfig,
} from "@/lib/ghl/config";
import type {
  GHLContactInput,
  GHLContactSyncResult,
  GHLContactSyncService as GHLContactSyncServiceInterface,
  GHLHttpClient,
  GHLIdempotencyStore,
} from "@/lib/ghl/types";

function errorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : undefined;
}

function retryDelay(attempt: number): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(resolve, 250 * (attempt + 1)),
  );
}

function normalizeContact(input: GHLContactInput) {
  const email = input.email?.trim().toLowerCase();
  const phone = input.phone?.trim();
  const name = input.name?.trim();
  const businessName = input.businessName?.trim();
  const interestedService = input.interestedService?.trim();
  const requirements = input.requirements?.trim();
  const conversationSummary =
    input.conversationSummary?.trim();

  return {
    email,
    phone,
    name,
    businessName,
    interestedService,
    requirements,
    conversationSummary,
  };
}

function buildPayload(
  input: GHLContactInput,
  config: GHLConfig,
) {
  const normalized = normalizeContact(input);
  const payload: Record<string, unknown> = {
    source: input.leadSource,
  };
  if (normalized.name) payload.firstName = normalized.name;
  if (normalized.email) payload.email = normalized.email;
  if (normalized.phone) payload.phone = normalized.phone;

  const customFields: Array<{ id: string; value: string }> = [];
  const addCustomField = (
    id: string | undefined,
    value: string | undefined,
  ) => {
    if (id && value) customFields.push({ id, value });
  };
  addCustomField(
    config.customFieldIds.businessName,
    normalized.businessName,
  );
  addCustomField(
    config.customFieldIds.interestedService,
    normalized.interestedService,
  );
  addCustomField(
    config.customFieldIds.requirements,
    normalized.requirements,
  );
  addCustomField(
    config.customFieldIds.conversationSummary,
    normalized.conversationSummary,
  );
  if (customFields.length > 0) {
    payload.customFields = customFields;
  }

  const tags: string[] = [];
  if (config.tags.chatbotLead) {
    tags.push(config.tags.chatbotLead);
  }
  if (
    input.explicitHumanHandoff &&
    config.tags.humanHandoff
  ) {
    tags.push(config.tags.humanHandoff);
  }
  if (
    input.consultationRequested &&
    config.tags.consultation
  ) {
    tags.push(config.tags.consultation);
  }
  if (tags.length > 0) payload.tags = tags;

  return payload;
}

export class GHLContactSyncService
  implements GHLContactSyncServiceInterface
{
  constructor(
    private readonly client: GHLHttpClient,
    private readonly config: GHLConfig,
    private readonly idempotencyStore: GHLIdempotencyStore,
  ) {}

  async sync(
    input: GHLContactInput,
  ): Promise<GHLContactSyncResult> {
    const normalized = normalizeContact(input);
    if (!normalized.email && !normalized.phone) {
      return {
        status: "failed",
        reason: "INVALID_CONTACT",
        retryable: false,
      };
    }

    const reservation = await this.idempotencyStore.reserve(
      input.idempotencyKey,
    );
    if (reservation.status === "completed") {
      return {
        status: "updated",
        contactId: reservation.contactId,
        duplicatePrevented: true,
      };
    }
    if (reservation.status === "duplicate") {
      return {
        status: "failed",
        reason: "INVALID_RESPONSE",
        retryable: false,
      };
    }

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        let existing:
          | { id: string }
          | undefined;
        if (normalized.email) {
          const matches = await this.client.searchContacts(
            this.config.locationId,
            normalized.email,
          );
          existing = matches[0];
        }
        if (!existing && normalized.phone) {
          const matches = await this.client.searchContacts(
            this.config.locationId,
            normalized.phone,
          );
          existing = matches[0];
        }

        const payload = buildPayload(input, this.config);
        let contactId: string;
        if (existing) {
          const updated = await this.client.updateContact(
            existing.id,
            payload,
          );
          contactId = updated.id;
          await this.idempotencyStore.settle(
            input.idempotencyKey,
            contactId,
          );
          return {
            status: "updated",
            contactId,
            duplicatePrevented: true,
          };
        }

        const created = await this.client.createContact(
          this.config.locationId,
          payload,
        );
        contactId = created.id;
        await this.idempotencyStore.settle(
          input.idempotencyKey,
          contactId,
        );
        return {
          status: "created",
          contactId,
          duplicatePrevented: true,
        };
      } catch (error) {
        const status = errorStatus(error);
        const timeout =
          error instanceof Error &&
          error.name === "TimeoutError";
        const retryable =
          timeout ||
          status === 429 ||
          Boolean(status && status >= 500) ||
          (!status && !timeout);
        if (retryable && attempt === 0) {
          await this.idempotencyStore.release(
            input.idempotencyKey,
          );
          await retryDelay(attempt);
          continue;
        }
        if (retryable) {
          await this.idempotencyStore.release(
            input.idempotencyKey,
          );
        }
        if (status === 401 || status === 403) {
          await this.idempotencyStore.release(
            input.idempotencyKey,
          );
          return {
            status: "failed",
            reason: "AUTHENTICATION",
            retryable: false,
          };
        }
        if (status === 429) {
          return {
            status: "failed",
            reason: "RATE_LIMITED",
            retryable: true,
          };
        }
        if (status && status >= 500) {
          return {
            status: "failed",
            reason: "SERVER_ERROR",
            retryable: true,
          };
        }
        if (timeout) {
          return {
            status: "failed",
            reason: "TIMEOUT",
            retryable: true,
          };
        }
        return {
          status: "failed",
          reason: "NETWORK_ERROR",
          retryable: true,
        };
      }
    }
    return {
      status: "failed",
      reason: "NETWORK_ERROR",
      retryable: true,
    };
  }
}
