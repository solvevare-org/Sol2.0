import "server-only";

import type {
  GHLIdempotencyStore,
} from "@/lib/ghl/types";

type UpstashGHLIdempotencyOptions = {
  url: string;
  token: string;
  fetchImpl?: typeof fetch;
};

const RESERVE_SCRIPT = `
local existing = redis.call('GET', KEYS[1])
if not existing then
  redis.call('SET', KEYS[1], 'pending', 'EX', ARGV[1])
  return 1
end
if existing == 'pending' then return 2 end
return cjson.decode(existing).contactId
`;

const SETTLE_SCRIPT = `
redis.call('SET', KEYS[1], cjson.encode({contactId=ARGV[1]}), 'EX', ARGV[2])
return 1
`;

const RELEASE_SCRIPT = `
local existing = redis.call('GET', KEYS[1])
if existing == 'pending' then
  redis.call('DEL', KEYS[1])
  return 1
end
return 0
`;

export class UpstashGHLIdempotencyStore
  implements GHLIdempotencyStore
{
  constructor(private readonly options: UpstashGHLIdempotencyOptions) {}

  static fromEnvironment(
    environment: NodeJS.ProcessEnv = process.env,
  ): UpstashGHLIdempotencyStore {
    const url = environment.UPSTASH_REDIS_REST_URL?.trim();
    const token = environment.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!url || !token) {
      throw new Error("Upstash Redis is required for GHL idempotency.");
    }
    return new UpstashGHLIdempotencyStore({ url, token });
  }

  private async command(command: string[]): Promise<unknown> {
    const response = await (this.options.fetchImpl ?? fetch)(
      this.options.url,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(command),
        cache: "no-store",
        signal: AbortSignal.timeout(5_000),
      },
    );
    const body = (await response.json()) as {
      result?: unknown;
      error?: string;
    };
    if (!response.ok || body.error || !("result" in body)) {
      throw new Error("GHL idempotency storage request failed.");
    }
    return body.result;
  }

  async reserve(idempotencyKey: string) {
    const result = await this.command([
      "EVAL",
      RESERVE_SCRIPT,
      "1",
      `ghl:sync:${idempotencyKey}`,
      "60",
    ]);
    if (result === 1) return { status: "reserved" as const };
    if (result === 2) return { status: "duplicate" as const };
    if (typeof result === "string") {
      return {
        status: "completed" as const,
        contactId: result,
      };
    }
    throw new Error("GHL idempotency returned an invalid result.");
  }

  async settle(
    idempotencyKey: string,
    contactId: string,
  ): Promise<void> {
    await this.command([
      "EVAL",
      SETTLE_SCRIPT,
      "1",
      `ghl:sync:${idempotencyKey}`,
      contactId,
      "2678400",
    ]);
  }

  async release(idempotencyKey: string): Promise<void> {
    await this.command([
      "EVAL",
      RELEASE_SCRIPT,
      "1",
      `ghl:sync:${idempotencyKey}`,
    ]);
  }
}
