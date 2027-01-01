/* eslint-disable @typescript-eslint/no-require-imports */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const root = process.cwd();
const moduleCache = new Map();

function loadTypeScript(relativePath) {
  const filename = path.resolve(root, relativePath);
  if (moduleCache.has(filename)) return moduleCache.get(filename);

  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const loadedModule = { exports: {} };
  moduleCache.set(filename, loadedModule.exports);

  const localRequire = (specifier) => {
    if (specifier === "server-only") return {};
    if (specifier.startsWith("@/")) {
      return loadTypeScript(path.join("src", `${specifier.slice(2)}.ts`));
    }
    if (specifier.startsWith(".")) {
      const resolved = path.resolve(path.dirname(filename), specifier);
      const candidates = [
        `${resolved}.ts`,
        path.join(resolved, "index.ts"),
      ];
      const candidate = candidates.find((item) => fs.existsSync(item));
      if (!candidate) {
        throw new Error(`Cannot resolve ${specifier} from ${filename}`);
      }
      return loadTypeScript(path.relative(root, candidate));
    }
    return require(specifier);
  };

  new Function("exports", "module", "require", output)(
    loadedModule.exports,
    loadedModule,
    localRequire,
  );
  return loadedModule.exports;
}

const {
  GHLContactSyncService,
} = loadTypeScript("src/lib/ghl/service.ts");
const {
  DisabledGHLService,
} = loadTypeScript("src/lib/ghl/disabled.ts");
const {
  syncGHLLeadWithEmailFallback,
} = loadTypeScript("src/lib/ghl/fallback.ts");
const {
  getGHLConfig,
  assertGHLConfig,
} = loadTypeScript("src/lib/ghl/config.ts");

const baseConfig = {
  enabled: true,
  authMode: "private-integration",
  apiToken: "test-token",
  locationId: "test-location",
  baseUrl: "https://example.invalid",
  apiVersion: "2021-07-28",
  customFieldIds: {},
  tags: {},
};

function lead(overrides = {}) {
  return {
    idempotencyKey: "4c9c10ca-554c-4bd7-bec2-93b5c4b70fc5",
    email: "visitor@example.com",
    phone: "+1 661 555 0100",
    name: "Visitor",
    businessName: "Example Co",
    interestedService: "GoHighLevel setup",
    requirements: "Set up GoHighLevel",
    conversationSummary: "Visitor asked about setup.",
    leadSource: "Solvevare Website AI Chatbot",
    ...overrides,
  };
}

function createIdempotency(reservation = "reserved") {
  const calls = { reserve: 0, settle: 0, release: 0 };
  return {
    calls,
    store: {
      async reserve() {
        calls.reserve += 1;
        if (reservation === "completed") {
          return {
            status: "completed",
            contactId: "existing-contact",
          };
        }
        if (reservation === "duplicate") {
          return { status: "duplicate" };
        }
        return { status: "reserved" };
      },
      async settle() {
        calls.settle += 1;
      },
      async release() {
        calls.release += 1;
      },
    },
  };
}

function createClient(overrides = {}) {
  const calls = {
    search: [],
    create: [],
    update: [],
  };
  return {
    calls,
    client: {
      async searchContacts(locationId, query) {
        calls.search.push({ locationId, query });
        return overrides.searchResult ?? [];
      },
      async createContact(locationId, payload) {
        calls.create.push({ locationId, payload });
        if (overrides.createError) throw overrides.createError;
        return { id: overrides.createdId ?? "created-contact" };
      },
      async updateContact(contactId, payload) {
        calls.update.push({ contactId, payload });
        if (overrides.updateError) throw overrides.updateError;
        return { id: contactId };
      },
    },
  };
}

test("new contact creation uses email lookup and creates a contact", async () => {
  const client = createClient();
  const idempotency = createIdempotency();
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );

  const result = await service.sync(lead());
  assert.equal(result.status, "created");
  assert.equal(result.contactId, "created-contact");
  assert.equal(client.calls.search[0].query, "visitor@example.com");
  assert.equal(client.calls.create.length, 1);
  assert.equal(client.calls.update.length, 0);
  assert.equal(idempotency.calls.settle, 1);
});

test("existing contact update prevents duplicate creation", async () => {
  const client = createClient({
    searchResult: [{ id: "existing-contact" }],
  });
  const idempotency = createIdempotency();
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );

  const result = await service.sync(lead());
  assert.equal(result.status, "updated");
  assert.equal(result.contactId, "existing-contact");
  assert.equal(client.calls.update.length, 1);
  assert.equal(client.calls.create.length, 0);
});

test("phone lookup is used when email has no match", async () => {
  const client = createClient({
    searchResult: [],
  });
  const idempotency = createIdempotency();
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );

  await service.sync(lead());
  assert.equal(client.calls.search[0].query, "visitor@example.com");
  assert.equal(client.calls.search[1].query, "+1 661 555 0100");
});

test("missing email and phone is rejected", async () => {
  const client = createClient();
  const idempotency = createIdempotency();
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );
  const result = await service.sync(
    lead({ email: undefined, phone: undefined }),
  );
  assert.equal(result.status, "failed");
  assert.equal(result.reason, "INVALID_CONTACT");
  assert.equal(client.calls.search.length, 0);
});

test("empty optional fields are omitted", async () => {
  const client = createClient();
  const idempotency = createIdempotency();
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );
  await service.sync(
    lead({
      name: "",
      businessName: "",
      interestedService: "",
      requirements: "",
      conversationSummary: "",
    }),
  );
  const payload = client.calls.create[0].payload;
  assert.equal(payload.firstName, undefined);
  assert.equal(payload.customFields, undefined);
  assert.equal(payload.tags, undefined);
});

test("authentication failure is classified safely", async () => {
  const error = new Error("auth");
  error.status = 401;
  const client = createClient({ createError: error });
  const idempotency = createIdempotency();
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );
  const result = await service.sync(lead());
  assert.equal(result.reason, "AUTHENTICATION");
  assert.equal(result.retryable, false);
});

test("timeout, rate limit, and server errors are classified", async () => {
  const timeout = new Error("timeout");
  timeout.name = "TimeoutError";
  const rateLimit = new Error("limited");
  rateLimit.status = 429;
  const server = new Error("server");
  server.status = 500;

  for (const [error, reason, retryable] of [
    [timeout, "TIMEOUT", true],
    [rateLimit, "RATE_LIMITED", true],
    [server, "SERVER_ERROR", true],
  ]) {
    const client = createClient({ createError: error });
    const idempotency = createIdempotency();
    const service = new GHLContactSyncService(
      client.client,
      baseConfig,
      idempotency.store,
    );
    const result = await service.sync(lead());
    assert.equal(result.reason, reason);
    assert.equal(result.retryable, retryable);
  }
});

test("retry after timeout can create after a later successful request", async () => {
  let attempt = 0;
  const client = createClient();
  client.client.createContact = async () => {
    attempt += 1;
    if (attempt === 1) {
      const error = new Error("timeout");
      error.name = "TimeoutError";
      throw error;
    }
    return { id: "created-after-retry" };
  };
  const idempotency = createIdempotency();
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );

  const result = await service.sync(lead());
  assert.equal(result.status, "created");
  assert.equal(result.contactId, "created-after-retry");
  assert.equal(attempt, 2);
  assert.equal(idempotency.calls.release, 1);
});

test("completed idempotency result prevents duplicate creation", async () => {
  const client = createClient();
  const idempotency = createIdempotency("completed");
  const service = new GHLContactSyncService(
    client.client,
    baseConfig,
    idempotency.store,
  );
  const result = await service.sync(lead());
  assert.equal(result.status, "updated");
  assert.equal(result.contactId, "existing-contact");
  assert.equal(result.duplicatePrevented, true);
  assert.equal(client.calls.search.length, 0);
});

test("disabled GHL service returns a safe disabled result", async () => {
  const service = new DisabledGHLService();
  const result = await service.sync(lead());
  assert.equal(result.status, "disabled");
  assert.equal(result.reason, "GHL_DISABLED");
});

test("GHL failure preserves email fallback", async () => {
  let emailFallbackCalled = false;
  let syncStatus;
  await syncGHLLeadWithEmailFallback(
    {
      async sync() {
        throw new Error("GHL unavailable");
      },
    },
    lead(),
    async () => {
      emailFallbackCalled = true;
    },
    (status) => {
      syncStatus = status;
    },
  );
  assert.equal(emailFallbackCalled, true);
  assert.equal(syncStatus, "failed");
});

test("GHL sync status is reported without changing email fallback behavior", async () => {
  let emailFallbackCalled = false;
  let syncStatus;
  await syncGHLLeadWithEmailFallback(
    {
      async sync() {
        return {
          status: "created",
          contactId: "contact-123",
          duplicatePrevented: false,
        };
      },
    },
    lead(),
    async () => {
      emailFallbackCalled = true;
    },
    (status) => {
      syncStatus = status;
    },
  );
  assert.equal(emailFallbackCalled, true);
  assert.equal(syncStatus, "created");
});

test("GHL configuration defaults to disabled and requires activation values", () => {
  const disabled = getGHLConfig({});
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.authMode, "private-integration");
  assert.equal(disabled.locationId, "");

  const enabled = getGHLConfig({
    GHL_ENABLED: "true",
    GHL_AUTH_MODE: "oauth",
    GHL_API_TOKEN: "test-token",
    GHL_LOCATION_ID: "test-location",
    GHL_CUSTOM_FIELD_BUSINESS_NAME_ID: "business-field",
    GHL_CUSTOM_FIELD_INTERESTED_SERVICE_ID: "service-field",
    GHL_CUSTOM_FIELD_REQUIREMENTS_ID: "requirements-field",
    GHL_CUSTOM_FIELD_CONVERSATION_SUMMARY_ID: "summary-field",
    GHL_TAG_CHATBOT_LEAD: "Chatbot Lead",
    GHL_TAG_HUMAN_HANDOFF: "Human Handoff",
    GHL_TAG_CONSULTATION: "Consultation",
  });
  assert.doesNotThrow(() => assertGHLConfig(enabled));
  assert.equal(enabled.authMode, "oauth");
});

test("enabled GHL configuration without token or location fails", () => {
  assert.throws(
    () =>
      assertGHLConfig(
        getGHLConfig({
          GHL_ENABLED: "true",
          GHL_LOCATION_ID: "test-location",
        }),
      ),
    /GHL_API_TOKEN/,
  );
  assert.throws(
    () =>
      assertGHLConfig(
        getGHLConfig({
          GHL_ENABLED: "true",
          GHL_API_TOKEN: "test-token",
        }),
      ),
    /GHL_LOCATION_ID/,
  );
});

test("enabled GHL configuration without mapping values fails closed", () => {
  assert.throws(
    () =>
      assertGHLConfig(
        getGHLConfig({
          GHL_ENABLED: "true",
          GHL_API_TOKEN: "test-token",
          GHL_LOCATION_ID: "test-location",
        }),
      ),
    /GHL_CUSTOM_FIELD_BUSINESS_NAME_ID/,
  );
});
