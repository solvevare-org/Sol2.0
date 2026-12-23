import "server-only";

import { createHash } from "node:crypto";

const RATE_WINDOW_SECONDS = 15 * 60;
const RATE_LIMIT = 5;
const IDEMPOTENCY_TTL_SECONDS = 15 * 60;

const reserveScript = `
local existing = redis.call('GET', KEYS[2])
if existing then return 2 end
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
if count > tonumber(ARGV[2]) then return 3 end
redis.call('SET', KEYS[2], 'pending', 'EX', ARGV[3])
return 1
`;

function getRedisConfiguration(): { url: string; token: string } {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!rawUrl || !token) throw new Error("Shared rate-limit storage is not configured.");

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Shared rate-limit storage URL is invalid.");
  }
  if (
    (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && url.protocol === "http:")) ||
    url.username ||
    url.password
  ) {
    throw new Error("Shared rate-limit storage URL must use HTTPS.");
  }

  return { url: url.toString(), token };
}

async function redisCommand(command: string[]): Promise<unknown> {
  const { url, token } = getRedisConfiguration();
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  const body: unknown = await response.json();

  if (
    !response.ok ||
    typeof body !== "object" ||
    body === null ||
    !("result" in body) ||
    "error" in body
  ) {
    throw new Error("Shared rate-limit storage request failed.");
  }

  return body.result;
}

function getKeys(ipAddress: string, idempotencyKey: string) {
  const ipHash = createHash("sha256").update(ipAddress).digest("hex");
  const window = Math.floor(Date.now() / (RATE_WINDOW_SECONDS * 1000));

  return {
    rateKey: `contact:rate:${ipHash}:${window}`,
    submissionKey: `contact:submission:${ipHash}:${idempotencyKey}`,
  };
}

export type SubmissionReservation = "reserved" | "duplicate" | "limited";

export async function reserveContactSubmission(
  ipAddress: string,
  idempotencyKey: string,
): Promise<SubmissionReservation> {
  const { rateKey, submissionKey } = getKeys(ipAddress, idempotencyKey);
  const result = await redisCommand([
    "EVAL",
    reserveScript,
    "2",
    rateKey,
    submissionKey,
    String(RATE_WINDOW_SECONDS + 1),
    String(RATE_LIMIT),
    String(IDEMPOTENCY_TTL_SECONDS),
  ]);
  if (result === 1) return "reserved";
  if (result === 2) return "duplicate";
  if (result === 3) return "limited";
  throw new Error("Shared rate-limit storage returned an invalid result.");
}

export async function releaseContactSubmission(
  ipAddress: string,
  idempotencyKey: string,
): Promise<void> {
  const { submissionKey } = getKeys(ipAddress, idempotencyKey);
  await redisCommand(["DEL", submissionKey]);
}
