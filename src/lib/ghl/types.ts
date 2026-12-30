export type GHLAuthMode =
  | "private-integration"
  | "oauth";

export type GHLContactInput = {
  idempotencyKey: string;
  email?: string;
  phone?: string;
  name?: string;
  businessName?: string;
  interestedService?: string;
  requirements?: string;
  conversationSummary?: string;
  leadSource: "Solvevare Website AI Chatbot";
  explicitHumanHandoff?: boolean;
  consultationRequested?: boolean;
};

export type GHLContactSyncResult =
  | {
      status: "created" | "updated";
      contactId: string;
      duplicatePrevented: boolean;
    }
  | {
      status: "disabled";
      reason: "GHL_DISABLED";
    }
  | {
      status: "failed";
      reason:
        | "INVALID_CONTACT"
        | "AUTHENTICATION"
        | "RATE_LIMITED"
        | "TIMEOUT"
        | "SERVER_ERROR"
        | "NETWORK_ERROR"
        | "INVALID_RESPONSE";
      retryable: boolean;
    };

export type GHLContactSyncService = {
  sync(input: GHLContactInput): Promise<GHLContactSyncResult>;
};

export type GHLHttpClient = {
  searchContacts(
    locationId: string,
    query: string,
  ): Promise<Array<{ id: string }>>;
  createContact(
    locationId: string,
    payload: Record<string, unknown>,
  ): Promise<{ id: string }>;
  updateContact(
    contactId: string,
    payload: Record<string, unknown>,
  ): Promise<{ id: string }>;
};

export type GHLIdempotencyStore = {
  reserve(
    idempotencyKey: string,
  ): Promise<
    | { status: "reserved" }
    | { status: "completed"; contactId: string }
    | { status: "duplicate" }
  >;
  settle(
    idempotencyKey: string,
    contactId: string,
  ): Promise<void>;
  release(idempotencyKey: string): Promise<void>;
};
