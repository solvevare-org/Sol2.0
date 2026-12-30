import "server-only";

import {
  assertGHLConfig,
  getGHLConfig,
} from "@/lib/ghl/config";
import { GHLHttpClient } from "@/lib/ghl/client";
import { DisabledGHLService } from "@/lib/ghl/disabled";
import { GHLContactSyncService } from "@/lib/ghl/service";
import { UpstashGHLIdempotencyStore } from "@/lib/ghl/idempotency";
import type {
  GHLContactSyncService as GHLContactSyncServiceType,
} from "@/lib/ghl/types";

export function createGHLService(
  environment: NodeJS.ProcessEnv = process.env,
): GHLContactSyncServiceType {
  const config = getGHLConfig(environment);
  if (!config.enabled) return new DisabledGHLService();
  assertGHLConfig(config);
  const client = new GHLHttpClient({
    apiToken: config.apiToken,
    authMode: config.authMode,
    baseUrl: config.baseUrl,
    apiVersion: config.apiVersion,
  });
  return new GHLContactSyncService(
    client,
    config,
    UpstashGHLIdempotencyStore.fromEnvironment(environment),
  );
}
