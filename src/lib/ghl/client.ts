import "server-only";

import type {
  GHLAuthMode,
  GHLHttpClient as GHLHttpClientInterface,
} from "@/lib/ghl/types";

type GHLClientOptions = {
  apiToken: string;
  authMode: GHLAuthMode;
  baseUrl: string;
  apiVersion: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

type GHLResponse = {
  contact?: { id?: string };
  contacts?: Array<{ id?: string }>;
  id?: string;
};

export class GHLHttpClient implements GHLHttpClientInterface {
  private readonly apiToken: string;
  private readonly authMode: GHLAuthMode;
  private readonly baseUrl: string;
  private readonly apiVersion: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: GHLClientOptions) {
    this.apiToken = options.apiToken;
    this.authMode = options.authMode;
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.apiVersion = options.apiVersion;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  private async request(
    path: string,
    init: RequestInit,
  ): Promise<GHLResponse> {
    const response = await this.fetchImpl(
      `${this.baseUrl}${path}`,
      {
        ...init,
        headers: {
          Authorization: `Bearer ${this.apiToken}`,
          Version: this.apiVersion,
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      },
    );

    if (!response.ok) {
      const error = new Error("GHL API request failed.");
      (error as Error & { status?: number }).status =
        response.status;
      throw error;
    }

    return (await response.json()) as GHLResponse;
  }

  async searchContacts(
    locationId: string,
    query: string,
  ): Promise<Array<{ id: string }>> {
    const params = new URLSearchParams({
      locationId,
      query,
    });
    const body = await this.request(
      `/contacts/?${params.toString()}`,
      { method: "GET" },
    );
    return (body.contacts ?? []).flatMap((contact) =>
      contact.id ? [{ id: contact.id }] : [],
    );
  }

  async createContact(
    locationId: string,
    payload: Record<string, unknown>,
  ): Promise<{ id: string }> {
    const body = await this.request("/contacts/", {
      method: "POST",
      body: JSON.stringify({
        locationId,
        ...payload,
      }),
    });
    const id = body.contact?.id ?? body.id;
    if (!id) throw new Error("GHL create response missing contact ID.");
    return { id };
  }

  async updateContact(
    contactId: string,
    payload: Record<string, unknown>,
  ): Promise<{ id: string }> {
    const body = await this.request(`/contacts/${contactId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    const id = body.contact?.id ?? body.id ?? contactId;
    return { id };
  }
}
