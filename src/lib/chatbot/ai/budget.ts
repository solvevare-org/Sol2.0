import "server-only";

import type {
  AIUsageBudgetStore,
  BudgetReservation,
} from "@/lib/chatbot/ai/types";
import { getChatbotRedisConfiguration } from "@/lib/chatbot/redis-config";

type UpstashBudgetStoreOptions = {
  url: string;
  token: string;
  monthlyBudgetUsd: number;
  keyPrefix?: string;
  fetchImpl?: typeof fetch;
};

const MONTH_TTL_SECONDS = 2_678_400;
const RESERVATION_TTL_SECONDS = 15 * 60;

const PRUNE_EXPIRED_RESERVATIONS = `
local clock = redis.call('TIME')
local now = tonumber(clock[1]) * 1000 + math.floor(tonumber(clock[2]) / 1000)
local expired = redis.call('ZRANGEBYSCORE', KEYS[4], '-inf', now)
for _, requestId in ipairs(expired) do
  local amount = tonumber(redis.call('HGET', KEYS[5], requestId) or '0')
  if amount > 0 then
    local reserved = tonumber(redis.call('GET', KEYS[3]) or '0') - amount
    if reserved > 0.000000000001 then
      redis.call('SET', KEYS[3], reserved)
    else
      redis.call('DEL', KEYS[3])
    end
  end
  redis.call('HDEL', KEYS[5], requestId)
  redis.call('ZREM', KEYS[4], requestId)
end
`;

const RESERVE_SCRIPT = `
${PRUNE_EXPIRED_RESERVATIONS}
local existing = redis.call('GET', KEYS[2])
if existing then return 2 end
local maximum = tonumber(ARGV[1])
local budget = tonumber(ARGV[2])
local spent = tonumber(redis.call('GET', KEYS[1]) or '0')
local reserved = tonumber(redis.call('GET', KEYS[3]) or '0')
if spent + reserved + maximum > budget then return 3 end
redis.call('INCRBYFLOAT', KEYS[3], maximum)
redis.call('HSET', KEYS[5], ARGV[5], maximum)
local expiry = now + tonumber(ARGV[4]) * 1000
redis.call('ZADD', KEYS[4], expiry, ARGV[5])
redis.call('SET', KEYS[2], cjson.encode({status='reserved', estimate=maximum, month=ARGV[6]}), 'EX', ARGV[3])
for index = 1, 5 do redis.call('EXPIRE', KEYS[index], ARGV[3]) end
return 1
`;

const SETTLE_SCRIPT = `
${PRUNE_EXPIRED_RESERVATIONS}
local existing = redis.call('GET', KEYS[2])
if not existing then return 0 end
local request = cjson.decode(existing)
if request.status == 'settled' or request.status == 'overrun' then return 2 end
if request.status ~= 'reserved' or request.month ~= ARGV[4] then return 0 end
local requestId = ARGV[1]
local amount = tonumber(redis.call('HGET', KEYS[5], requestId) or '0')
if amount > 0 then
  local reserved = tonumber(redis.call('GET', KEYS[3]) or '0') - amount
  if reserved > 0.000000000001 then
    redis.call('SET', KEYS[3], reserved)
  else
    redis.call('DEL', KEYS[3])
  end
end
redis.call('ZREM', KEYS[4], requestId)
redis.call('HDEL', KEYS[5], requestId)
local actual = tonumber(ARGV[2])
redis.call('INCRBYFLOAT', KEYS[1], actual)
local overrun = amount <= 0 or actual > tonumber(request.estimate) + 0.000000000001
local status = overrun and 'overrun' or 'settled'
redis.call('SET', KEYS[2], cjson.encode({status=status, actual=actual, month=request.month}), 'EX', ARGV[3])
for index = 1, 5 do redis.call('EXPIRE', KEYS[index], ARGV[3]) end
if overrun then return 3 end
return 1
`;

const RELEASE_SCRIPT = `
${PRUNE_EXPIRED_RESERVATIONS}
local existing = redis.call('GET', KEYS[2])
if not existing then return 0 end
local request = cjson.decode(existing)
if request.status ~= 'reserved' or request.month ~= ARGV[3] then return 2 end
local requestId = ARGV[2]
local amount = tonumber(redis.call('HGET', KEYS[5], requestId) or '0')
if amount > 0 then
  local reserved = tonumber(redis.call('GET', KEYS[3]) or '0') - amount
  if reserved > 0.000000000001 then
    redis.call('SET', KEYS[3], reserved)
  else
    redis.call('DEL', KEYS[3])
  end
end
redis.call('ZREM', KEYS[4], requestId)
redis.call('HDEL', KEYS[5], requestId)
redis.call('SET', KEYS[2], cjson.encode({status='released', month=request.month}), 'EX', ARGV[1])
return 1
`;

function getMonthKey(now = new Date()) {
  return now.toISOString().slice(0, 7);
}

export class UpstashBudgetStore implements AIUsageBudgetStore {
  private readonly url: string;
  private readonly token: string;
  private readonly monthlyBudgetUsd: number;
  private readonly keyPrefix: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: UpstashBudgetStoreOptions) {
    this.url = options.url;
    this.token = options.token;
    this.monthlyBudgetUsd = options.monthlyBudgetUsd;
    this.keyPrefix = options.keyPrefix ?? "";
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  static fromEnvironment(
    monthlyBudgetUsd: number,
    environment: NodeJS.ProcessEnv = process.env,
    fetchImpl?: typeof fetch,
  ): UpstashBudgetStore {
    const configuration = getChatbotRedisConfiguration(environment);
    return new UpstashBudgetStore({
      ...configuration,
      monthlyBudgetUsd,
      ...(fetchImpl ? { fetchImpl } : {}),
    });
  }

  private async command(command: string[]): Promise<unknown> {
    const response = await this.fetchImpl(this.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    const body = (await response.json()) as {
      result?: unknown;
      error?: string;
    };
    if (
      !response.ok ||
      body.error ||
      !("result" in body)
    ) {
      throw new Error("Upstash budget request failed.");
    }
    return body.result;
  }

  private keys(requestId: string, month = getMonthKey()) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      throw new Error("AI budget month key is invalid.");
    }
    return {
      month,
      monthlyKey: `${this.keyPrefix}ai:budget:${month}`,
      requestKey: `${this.keyPrefix}ai:budget:request:${requestId}`,
      reservedKey: `${this.keyPrefix}ai:budget:reserved:${month}`,
      reservationsKey: `${this.keyPrefix}ai:budget:reservations:${month}`,
      reservationAmountsKey:
        `${this.keyPrefix}ai:budget:reservation-amounts:${month}`,
    };
  }

  async reserve(
    requestId: string,
    maximumCostUsd: number,
  ): Promise<BudgetReservation> {
    if (!Number.isFinite(maximumCostUsd) || maximumCostUsd < 0) {
      throw new Error("AI budget reservation must be a non-negative number.");
    }
    const keys = this.keys(requestId);
    const result = await this.command([
      "EVAL",
      RESERVE_SCRIPT,
      "5",
      keys.monthlyKey,
      keys.requestKey,
      keys.reservedKey,
      keys.reservationsKey,
      keys.reservationAmountsKey,
      String(maximumCostUsd),
      String(this.monthlyBudgetUsd),
      String(MONTH_TTL_SECONDS),
      String(RESERVATION_TTL_SECONDS),
      requestId,
      keys.month,
    ]);
    if (result === 1) {
      return {
        status: "reserved",
        requestId,
        estimatedCostUsd: maximumCostUsd,
        monthKey: keys.month,
      };
    }
    if (result === 2) {
      return { status: "duplicate", requestId };
    }
    if (result === 3) {
      return { status: "limited", requestId };
    }
    throw new Error("Upstash budget returned an invalid reservation.");
  }

  async settle(
    requestId: string,
    actualCostUsd: number,
    monthKey = getMonthKey(),
  ): Promise<void> {
    if (!Number.isFinite(actualCostUsd) || actualCostUsd < 0) {
      throw new Error("Actual AI usage cost must be a non-negative number.");
    }
    const keys = this.keys(requestId, monthKey);
    const result = await this.command([
      "EVAL",
      SETTLE_SCRIPT,
      "5",
      keys.monthlyKey,
      keys.requestKey,
      keys.reservedKey,
      keys.reservationsKey,
      keys.reservationAmountsKey,
      requestId,
      String(actualCostUsd),
      String(MONTH_TTL_SECONDS),
      keys.month,
    ]);
    if (result === 3) {
      throw new Error(
        "AI usage exceeded its reservation; actual usage was recorded.",
      );
    }
    if (result !== 1 && result !== 2) {
      throw new Error("Upstash budget could not settle usage.");
    }
  }

  async release(
    requestId: string,
    monthKey = getMonthKey(),
  ): Promise<void> {
    const keys = this.keys(requestId, monthKey);
    const result = await this.command([
      "EVAL",
      RELEASE_SCRIPT,
      "5",
      keys.monthlyKey,
      keys.requestKey,
      keys.reservedKey,
      keys.reservationsKey,
      keys.reservationAmountsKey,
      String(MONTH_TTL_SECONDS),
      requestId,
      keys.month,
    ]);
    if (result !== 1 && result !== 2) {
      throw new Error("Upstash budget could not release usage.");
    }
  }
}
