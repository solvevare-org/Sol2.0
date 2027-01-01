/* eslint-disable @typescript-eslint/no-require-imports */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const root = process.cwd();
const moduleCache = new Map();
const moduleOverrides = new Map();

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
    if (moduleOverrides.has(specifier)) {
      return moduleOverrides.get(specifier);
    }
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

const { handleChatRequest } = loadTypeScript(
  "src/lib/chatbot/api/handler.ts",
);
const { reserveChatRequest } = loadTypeScript(
  "src/lib/email/rate-limit.ts",
);
const {
  buildChatRequest,
  buildConversationHistory,
  buildLeadSubmission,
  describeLeadOutcome,
  LeadSubmissionError,
  submitLead,
} = loadTypeScript("src/lib/chatbot/ui/chat-flow.ts");
const {
  contactSubmissionSchema,
  contactValueSchema,
  locationValueSchema,
  isValidEmailAddress,
  isValidLocation,
} = loadTypeScript("src/lib/validation/contact.ts");
const { readJsonRequest } = loadTypeScript(
  "src/lib/http/request-security.ts",
);

const requestId = "4c9c10ca-554c-4bd7-bec2-93b5c4b70fc5";
const redisEnvironmentKeys = [
  "NODE_ENV",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "CHATBOT_TEST_REDIS_ENABLED",
  "CHATBOT_TEST_REDIS_REST_URL",
  "CHATBOT_TEST_REDIS_REST_TOKEN",
];

async function withEnvironment(values, operation) {
  const previous = Object.fromEntries(
    redisEnvironmentKeys.map((key) => [key, process.env[key]]),
  );
  try {
    for (const key of redisEnvironmentKeys) {
      if (values[key] === undefined) delete process.env[key];
      else process.env[key] = values[key];
    }
    return await operation();
  } finally {
    for (const key of redisEnvironmentKeys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

function createRequest(payload, options = {}) {
  const headers = {
    "content-type": "application/json",
    host: "solvevare.com",
    origin: "https://solvevare.com",
    ...(options.headers ?? {}),
  };
  return new Request("https://solvevare.com/api/chat", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
}

function createStreamRequest(
  chunks,
  headers = {},
  { fail = false, pending = false, onCancel } = {},
) {
  const body = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(new TextEncoder().encode(chunk));
      }
      if (fail) controller.error(new Error("stream failed"));
      else if (!pending) controller.close();
    },
    cancel() {
      onCancel?.();
    },
  });
  return new Request("https://solvevare.com/api/chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body,
    duplex: "half",
  });
}

function answeredResponse() {
  return {
    status: "answered",
    answer: "Grounded answer",
    confidence: "high",
    sources: [
      {
        chunkId: "chunk:company:contact:1",
        documentId: "company:contact",
        sourceUrl: "/contact/",
        title: "Contact",
      },
    ],
    selectedContext: {
      documentType: "company",
      sectionType: "company-contact",
    },
    retrieval: {
      query: "contact",
      status: "matched",
      confidence: "high",
      results: [],
      selectedContext: {},
      candidateCount: 1,
    },
  };
}

function defaultDependencies(overrides = {}) {
  return {
    generate: async () => answeredResponse(),
    reserveChatRequest: async () => "reserved",
    createRequestId: () => requestId,
    ...overrides,
  };
}

test("bounded JSON reader accepts valid bodies under and at the byte limit", async () => {
  const underLimit = await readJsonRequest(
    createStreamRequest(['{"ok":true}']),
    32,
  );
  assert.deepEqual(underLimit, {
    ok: true,
    payload: { ok: true },
  });

  const limit = 32;
  const prefix = '{"value":"';
  const suffix = '"}';
  const exactBody =
    prefix + "x".repeat(limit - prefix.length - suffix.length) + suffix;
  assert.equal(Buffer.byteLength(exactBody), limit);
  const exactLimit = await readJsonRequest(
    createStreamRequest([exactBody]),
    limit,
  );
  assert.equal(exactLimit.ok, true);
});

test("bounded JSON reader rejects streamed oversize with missing or misleading length", async () => {
  for (const headers of [{}, { "content-length": "1" }]) {
    const result = await readJsonRequest(
      createStreamRequest(['{"value":"long"}'], headers),
      8,
    );
    assert.equal(result.ok, false);
    assert.equal(result.status, 413);
    assert.equal(result.code, "PAYLOAD_TOO_LARGE");
  }
});

test("bounded JSON reader rejects an oversized declared length and cancels the body", async () => {
  let cancelled = false;
  const request = createStreamRequest(
    [],
    { "content-length": "9" },
    {
      pending: true,
      onCancel: () => { cancelled = true; },
    },
  );
  const result = await readJsonRequest(request, 8);

  assert.equal(result.ok, false);
  assert.equal(result.status, 413);
  assert.equal(cancelled, true);
});

test("bounded JSON reader preserves malformed JSON and stream failure errors", async () => {
  const malformed = await readJsonRequest(
    createStreamRequest(["{"]),
    8,
  );
  assert.equal(malformed.ok, false);
  assert.equal(malformed.status, 400);
  assert.equal(malformed.code, "INVALID_JSON");

  const failed = await readJsonRequest(
    createStreamRequest(["{"], {}, { fail: true }),
    8,
  );
  assert.equal(failed.ok, false);
  assert.equal(failed.status, 400);
  assert.equal(failed.code, "INVALID_REQUEST");
});

test("valid chat request calls generation with bounded context", async () => {
  let captured;
  const response = await handleChatRequest(
    createRequest({
      requestId,
      message: "What is Solvevare?",
      conversation: [
        { role: "user", content: "Tell me about Solvevare." },
        { role: "assistant", content: "Solvevare provides connected systems." },
      ],
      context: {
        documentType: "company",
        sectionType: "company-overview",
      },
    }),
    defaultDependencies({
      generate: async (input) => {
        captured = input;
        return answeredResponse();
      },
    }),
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.status, "answered");
  assert.equal(body.sources[0].sourceUrl, "/contact/");
  assert.equal(captured.question, "What is Solvevare?");
  assert.equal(captured.conversation.length, 2);
  assert.equal(captured.context.documentType, "company");
});

test("chat rate-limit requests use isolated test Redis keys in development", async () => {
  const originalFetch = global.fetch;
  let capturedUrl;
  let capturedHeaders;
  let command;
  try {
    await withEnvironment(
      {
        NODE_ENV: "development",
        UPSTASH_REDIS_REST_URL: "https://production-redis.example",
        UPSTASH_REDIS_REST_TOKEN: "production-token",
        CHATBOT_TEST_REDIS_ENABLED: "true",
        CHATBOT_TEST_REDIS_REST_URL: "https://test-redis.example",
        CHATBOT_TEST_REDIS_REST_TOKEN: "test-token",
      },
      async () => {
        global.fetch = async (url, options) => {
          capturedUrl = url;
          capturedHeaders = options.headers;
          command = JSON.parse(options.body);
          return Response.json({ result: 1 });
        };
        assert.equal(
          await reserveChatRequest("isolated-browser-ip", "isolated-chat-id"),
          "reserved",
        );
      },
    );
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(capturedUrl, "https://test-redis.example/");
  assert.equal(
    new Headers(capturedHeaders).get("authorization"),
    "Bearer test-token",
  );
  assert.match(command[3], /^chatbot:test:chat:rate:/);
  assert.match(
    command[4],
    /^chatbot:test:chat:submission:[a-f0-9]{64}:isolated-chat-id$/,
  );
});

test("chat rate-limit retains production keys when test Redis is disabled", async () => {
  const originalFetch = global.fetch;
  let capturedUrl;
  let command;
  try {
    await withEnvironment(
      {
        NODE_ENV: "production",
        UPSTASH_REDIS_REST_URL: "https://production-redis.example",
        UPSTASH_REDIS_REST_TOKEN: "production-token",
        CHATBOT_TEST_REDIS_ENABLED: "false",
      },
      async () => {
        global.fetch = async (url, options) => {
          capturedUrl = url;
          command = JSON.parse(options.body);
          return Response.json({ result: 1 });
        };
        assert.equal(
          await reserveChatRequest("production-ip", "production-chat-id"),
          "reserved",
        );
      },
    );
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(capturedUrl, "https://production-redis.example/");
  assert.match(command[3], /^chat:rate:/);
  assert.match(
    command[4],
    /^chat:submission:[a-f0-9]{64}:production-chat-id$/,
  );
});

test("invalid and empty chat messages are rejected", async () => {
  const empty = await handleChatRequest(
    createRequest({ requestId, message: " " }),
    defaultDependencies(),
  );
  assert.equal(empty.status, 400);

  const missing = await handleChatRequest(
    createRequest({ requestId }),
    defaultDependencies(),
  );
  assert.equal(missing.status, 400);
});

test("oversized chat requests are rejected", async () => {
  const request = createRequest(
    { requestId, message: "test" },
    {
      headers: {
        "content-length": "32769",
      },
    },
  );
  const response = await handleChatRequest(
    request,
    defaultDependencies(),
  );
  assert.equal(response.status, 413);
});

test("origin validation rejects cross-site requests", async () => {
  const request = createRequest(
    { requestId, message: "test" },
    {
      headers: {
        origin: "https://example.com",
      },
    },
  );
  const response = await handleChatRequest(
    request,
    defaultDependencies(),
  );
  assert.equal(response.status, 403);
});

test("chat rate limiting returns 429", async () => {
  const response = await handleChatRequest(
    createRequest({ requestId, message: "test" }),
    defaultDependencies({
      reserveChatRequest: async () => "limited",
    }),
  );
  assert.equal(response.status, 429);
});

test("duplicate chat requests return 409", async () => {
  const response = await handleChatRequest(
    createRequest({ requestId, message: "test" }),
    defaultDependencies({
      reserveChatRequest: async () => "duplicate",
    }),
  );
  assert.equal(response.status, 409);
});

test("conversation history is limited to eight messages", async () => {
  const messages = Array.from({ length: 12 }, (_, index) => ({
    id: index,
    sender: index % 2 === 0 ? "user" : "solvevare",
    text: `Message ${index}`,
  }));
  const history = buildConversationHistory(messages);
  assert.equal(history.length, 8);
  assert.equal(history[0].content, "Message 4");
});

test("chat API rejects conversation history over eight messages", async () => {
  const response = await handleChatRequest(
    createRequest({
      requestId,
      message: "test",
      conversation: Array.from({ length: 9 }, (_, index) => ({
        role: "user",
        content: `Message ${index}`,
      })),
    }),
    defaultDependencies(),
  );
  assert.equal(response.status, 400);
});

test("chat request context and request ID are preserved", () => {
  const request = buildChatRequest(
    [{ id: 1, sender: "user", text: "Earlier" }],
    "Follow-up",
    {
      serviceSlug: "setup",
      serviceGroup: "gohighlevel",
      industrySlug: "hvac",
    },
    requestId,
  );
  assert.equal(request.requestId, requestId);
  assert.equal(request.message, "Follow-up");
  assert.equal(request.conversation[0].role, "user");
  assert.equal(request.context.serviceSlug, "setup");
  assert.equal(request.context.serviceGroup, "gohighlevel");
});

test("chat API preserves the selected service group for follow-ups", async () => {
  let generatedInput;
  const response = await handleChatRequest(
    createRequest({
      requestId,
      message: "What does it include?",
      context: {
        serviceSlug: "appointment-booking",
        serviceGroup: "ai-agents",
      },
    }),
    defaultDependencies({
      generate: async (input) => {
        generatedInput = input;
        return answeredResponse();
      },
    }),
  );

  assert.equal(response.status, 200);
  assert.equal(generatedInput.context.serviceSlug, "appointment-booking");
  assert.equal(generatedInput.context.serviceGroup, "ai-agents");
});

test("low-confidence and unsupported generation statuses are returned safely", async () => {
  for (const status of ["unsupported", "clarification"]) {
    const response = await handleChatRequest(
      createRequest({ requestId, message: "test" }),
      defaultDependencies({
        generate: async () => ({
          ...answeredResponse(),
          status,
          confidence: status === "clarification" ? "low" : "none",
          answer:
            status === "clarification"
              ? "Clarify"
              : "Unavailable",
          sources: [],
        }),
      }),
    );
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.status, status);
  }
});

test("explicit human handoff survives an answered response", async () => {
  const response = await handleChatRequest(
    createRequest({ requestId, message: "Show me the contact page." }),
    defaultDependencies({
      generate: async () => ({
        ...answeredResponse(),
        handoff: true,
      }),
    }),
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.status, "answered");
  assert.equal(body.handoff, true);
  assert.equal(body.sources[0].sourceUrl, "/contact/");
});

test("provider timeout, errors, and budget exhaustion are returned safely", async () => {
  for (const status of [
    "provider_timeout",
    "provider_error",
    "provider_rate_limited",
    "budget_exhausted",
  ]) {
    const response = await handleChatRequest(
      createRequest({ requestId, message: "test" }),
      defaultDependencies({
        generate: async () => ({
          ...answeredResponse(),
          status,
          answer: "Safe fallback",
          sources: [],
          confidence: "none",
        }),
      }),
    );
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.status, status);
    assert.equal(body.handoff, true);
  }
});

test("unexpected generation errors return a safe 503", async () => {
  const response = await handleChatRequest(
    createRequest({ requestId, message: "test" }),
    defaultDependencies({
      generate: async () => {
        throw new Error("failure");
      },
    }),
  );
  assert.equal(response.status, 503);
});

test("chat generation deadline returns a grounded timeout fallback and recovers", async () => {
  let attempt = 0;
  const timed = await handleChatRequest(
    createRequest({ requestId, message: "Hi" }),
    defaultDependencies({
      generationDeadlineMs: 20,
      generate: async () => {
        await new Promise((resolve) => setTimeout(resolve, 80));
        return answeredResponse();
      },
    }),
  );
  assert.equal(timed.status, 200);
  const timedBody = await timed.json();
  assert.equal(timedBody.status, "provider_timeout");
  assert.equal(timedBody.handoff, true);

  const recovered = await handleChatRequest(
    createRequest({ requestId, message: "Hi" }),
    defaultDependencies({
      generate: async () => {
        attempt += 1;
        return answeredResponse();
      },
    }),
  );
  assert.equal(recovered.status, 200);
  assert.equal((await recovered.json()).status, "answered");
  assert.equal(attempt, 1);
});

test("chat reservation deadline is bounded and returns 503", async () => {
  const response = await handleChatRequest(
    createRequest({ requestId, message: "Hi" }),
    defaultDependencies({
      reserveChatRequest: async () => {
        await new Promise((resolve) => setTimeout(resolve, 5_100));
        return "reserved";
      },
    }),
  );
  assert.equal(response.status, 503);
});

test("lead capture payload preserves existing contact fields", () => {
  const payload = buildLeadSubmission({
    idempotencyKey: requestId,
    need: "GoHighLevel setup",
    name: "Visitor",
    business: "Example Co",
    location: "Austin, Texas",
    interestedService: "GoHighLevel setup",
    conversationSummary: "Visitor: setup",
    contact: "visitor@example.com",
  });

  assert.equal(payload.need, "GoHighLevel setup");
  assert.equal(payload.name, "Visitor");
  assert.equal(payload.business, "Example Co");
  assert.equal(payload.location, "Austin, Texas");
  assert.equal(payload.interestedService, "GoHighLevel setup");
  assert.equal(payload.conversationSummary, "Visitor: setup");
  assert.equal(payload.website, "");

  const parsed = contactSubmissionSchema.safeParse(payload);
  assert.equal(parsed.success, true);
  assert.equal(
    contactSubmissionSchema.safeParse({ ...payload, location: "x".repeat(201) })
      .success,
    false,
  );
  assert.equal(
    contactSubmissionSchema.safeParse({ ...payload, location: "qa@example.com" })
      .success,
    false,
  );
  assert.equal(
    contactSubmissionSchema.safeParse({ ...payload, location: "+44 20 7946 0958" })
      .success,
    false,
  );
});

test("lead contact validation rejects malformed email and accepts trimmed email and international phone", () => {
  for (const contact of [
    "rahatexample.com",
    "user@",
    "user@example",
    "user@example..com",
    "user@@example.com",
    "123456",
    " ",
  ]) {
    assert.equal(
      contactValueSchema.safeParse(contact).success,
      false,
      `Expected ${JSON.stringify(contact)} to be rejected`,
    );
  }
  const email = contactValueSchema.safeParse(" name+test@example.com ");
  assert.equal(email.success, true);
  if (email.success) assert.equal(email.data, "name+test@example.com");
  assert.equal(
    contactValueSchema.safeParse("+44 20 7946 0958").success,
    true,
  );
});

test("location validation rejects email, phone, and punctuation while accepting addresses", () => {
  for (const location of [
    "qa@example.com",
    "+44 20 7946 0958",
    "1234567890",
    "...",
    " ",
  ]) {
    assert.equal(
      locationValueSchema.safeParse(location).success,
      false,
      `Expected ${JSON.stringify(location)} to be rejected`,
    );
  }
  for (const location of [
    "Austin, Texas",
    "Karachi, Sindh",
    "دبي، الإمارات العربية المتحدة",
    "12 Collins Street, Melbourne VIC",
    "Greater London",
  ]) {
    assert.equal(
      isValidLocation(location),
      true,
      `Expected ${JSON.stringify(location)} to be accepted`,
    );
  }
});

test("malformed contact-only inputs are rejected with exact reproduction coverage", () => {
  for (const contact of [
    "user@example.com?",
    "user@example..com",
    "user@example.c0",
    "user@",
    "rahatexample.com",
    " ",
  ]) {
    assert.equal(
      contactValueSchema.safeParse(contact).success,
      false,
      `Expected ${JSON.stringify(contact)} to be rejected`,
    );
  }
  assert.equal(isValidEmailAddress("name+test@example.com"), true);
  assert.equal(isValidEmailAddress("name+test@sub.example.co.uk"), true);
  assert.equal(contactValueSchema.safeParse("+92 300 1234567").success, true);
});

test("server lead validation rejects punctuation-only name and business values", () => {
  const validPayload = buildLeadSubmission({
    idempotencyKey: requestId,
    need: "Setup",
    name: "A.",
    business: "HVAC",
    contact: "visitor@example.com",
  });
  assert.equal(contactSubmissionSchema.safeParse(validPayload).success, true);
  assert.equal(
    contactSubmissionSchema.safeParse({ ...validPayload, name: "..." })
      .success,
    false,
  );
  assert.equal(
    contactSubmissionSchema.safeParse({ ...validPayload, business: "???" })
      .success,
    false,
  );
});

test("contact API blocks malformed email before reservation and protects uncertain delivery", async () => {
  const validationModule = loadTypeScript("src/lib/validation/contact.ts");
  const securityModule = loadTypeScript("src/lib/http/request-security.ts");
  const { ContactDeliveryError } = loadTypeScript("src/lib/email/mailer.ts");
  let reserveCount = 0;
  let releaseCount = 0;
  let crmStatus = "disabled";
  const mailerModule = {
    ContactDeliveryError,
    getSmtpConfiguration: () => ({}),
    sendContactNotification: async () => {
      throw new ContactDeliveryError("uncertain", false);
    },
  };
  const rateLimitModule = {
    async reserveContactSubmission() {
      reserveCount += 1;
      return "reserved";
    },
    async releaseContactSubmission() {
      releaseCount += 1;
    },
  };
  const fallbackModule = {
    async syncGHLLeadWithEmailFallback(
      _service,
      _input,
      emailFallback,
      onSyncResult,
    ) {
      onSyncResult(crmStatus);
      await emailFallback();
    },
  };

  moduleOverrides.set("@/lib/email/mailer", mailerModule);
  moduleOverrides.set("@/lib/email/rate-limit", rateLimitModule);
  moduleOverrides.set("@/lib/http/request-security", securityModule);
  moduleOverrides.set("@/lib/validation/contact", validationModule);
  moduleOverrides.set("@/lib/ghl/fallback", fallbackModule);
  moduleOverrides.set("@/lib/ghl/runtime", {
    createGHLService: () => ({ async sync() { return { status: "disabled" }; } }),
  });

  try {
    const { POST } = loadTypeScript("src/app/api/contact/route.ts");
    const makeRequest = (contact) =>
      new Request("https://solvevare.com/api/contact/", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "solvevare.com",
          origin: "https://solvevare.com",
        },
        body: JSON.stringify({
          idempotencyKey: requestId,
          need: "Setup",
          business: "Example Co",
          contact,
        }),
      });

    const invalid = await POST(makeRequest("user@example..com"));
    assert.equal(invalid.status, 400);
    assert.equal(reserveCount, 0);

    const uncertain = await POST(makeRequest("visitor@example.com"));
    assert.equal(uncertain.status, 502);
    assert.equal((await uncertain.json()).code, "DELIVERY_UNCERTAIN");
    assert.equal(releaseCount, 0);

    mailerModule.sendContactNotification = async () => {
      throw new ContactDeliveryError("rejected", true);
    };
    const rejected = await POST(makeRequest("visitor@example.com"));
    assert.equal(rejected.status, 502);
    assert.equal((await rejected.json()).code, "EMAIL_DELIVERY_FAILED");
    assert.equal(releaseCount, 1);

    crmStatus = "created";
    mailerModule.sendContactNotification = async () => {
      throw new ContactDeliveryError("uncertain", false);
    };
    const partial = await POST(makeRequest("visitor@example.com"));
    const partialBody = await partial.json();
    assert.equal(partial.status, 200);
    assert.equal(partialBody.ok, true);
    assert.equal(partialBody.crmSync, "created");
    assert.equal(partialBody.teamNotification, "unknown");
    assert.equal(releaseCount, 1);
  } finally {
    for (const specifier of [
      "@/lib/email/mailer",
      "@/lib/email/rate-limit",
      "@/lib/http/request-security",
      "@/lib/validation/contact",
      "@/lib/ghl/fallback",
      "@/lib/ghl/runtime",
    ]) {
      moduleOverrides.delete(specifier);
    }
  }
});

test("partial CRM success keeps the same idempotency key blocked from replay", async () => {
  const validationModule = loadTypeScript("src/lib/validation/contact.ts");
  const securityModule = loadTypeScript("src/lib/http/request-security.ts");
  const { ContactDeliveryError } = loadTypeScript("src/lib/email/mailer.ts");
  const reserved = new Set();
  let releaseCount = 0;
  let deliveryCount = 0;
  const mailerModule = {
    ContactDeliveryError,
    getSmtpConfiguration: () => ({}),
    async sendContactNotification() {
      deliveryCount += 1;
      throw new ContactDeliveryError("team email rejected explicitly", true);
    },
  };
  const rateLimitModule = {
    async reserveContactSubmission(_ip, key) {
      if (reserved.has(key)) return "duplicate";
      reserved.add(key);
      return "reserved";
    },
    async releaseContactSubmission(_ip, key) {
      releaseCount += 1;
      reserved.delete(key);
    },
  };
  const fallbackModule = {
    async syncGHLLeadWithEmailFallback(_service, _input, emailFallback, onSyncResult) {
      onSyncResult("created");
      await emailFallback();
    },
  };
  moduleOverrides.set("@/lib/email/mailer", mailerModule);
  moduleOverrides.set("@/lib/email/rate-limit", rateLimitModule);
  moduleOverrides.set("@/lib/http/request-security", securityModule);
  moduleOverrides.set("@/lib/validation/contact", validationModule);
  moduleOverrides.set("@/lib/ghl/fallback", fallbackModule);
  moduleOverrides.set("@/lib/ghl/runtime", {
    createGHLService: () => ({ async sync() { return { status: "created" }; } }),
  });
  try {
    moduleCache.delete(path.resolve(root, "src/app/api/contact/route.ts"));
    const { POST } = loadTypeScript("src/app/api/contact/route.ts");
    const makeRequest = () =>
      new Request("https://solvevare.com/api/contact/", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "solvevare.com",
          origin: "https://solvevare.com",
        },
        body: JSON.stringify({
          idempotencyKey: requestId,
          need: "Setup",
          business: "Example Co",
          contact: "visitor@example.com",
        }),
      });
    const first = await POST(makeRequest());
    assert.equal(first.status, 200);
    assert.equal((await first.json()).crmSync, "created");
    assert.equal(releaseCount, 0);
    const replay = await POST(makeRequest());
    assert.equal(replay.status, 409);
    assert.equal((await replay.json()).code, "DUPLICATE_SUBMISSION");
    assert.equal(deliveryCount, 1);
  } finally {
    for (const specifier of [
      "@/lib/email/mailer",
      "@/lib/email/rate-limit",
      "@/lib/http/request-security",
      "@/lib/validation/contact",
      "@/lib/ghl/fallback",
      "@/lib/ghl/runtime",
    ]) {
      moduleOverrides.delete(specifier);
    }
  }
});

test("contact submission failure preserves the original error", async () => {
  await assert.rejects(
    () =>
      submitLead(
        buildLeadSubmission({
          idempotencyKey: requestId,
          need: "Setup",
          business: "Example Co",
          contact: "visitor@example.com",
        }),
        async () =>
          new Response(
            JSON.stringify({
              ok: false,
              code: "EMAIL_DELIVERY_FAILED",
              teamNotification: "failed",
              message: "The team notification was not accepted.",
            }),
            { status: 502 },
          ),
      ),
    /details are still here; please try again/,
  );
});

test("non-JSON and missing-status delivery responses are unknown, not retryable", async () => {
  const basePayload = buildLeadSubmission({
    idempotencyKey: requestId,
    need: "Setup",
    business: "Example Co",
    contact: "visitor@example.com",
  });
  for (const fetchImpl of [
    async () => new Response("Bad Gateway", { status: 502 }),
    async () =>
      new Response(
        JSON.stringify({ ok: false, message: "Please try again later." }),
        { status: 502 },
      ),
  ]) {
    await assert.rejects(
      () => submitLead(basePayload, fetchImpl),
      (error) =>
        error instanceof LeadSubmissionError &&
        error.code === "DELIVERY_UNCERTAIN" &&
        !error.retryable,
    );
  }
});

test("unexpected 502 status codes are unknown rather than definite failure", async () => {
  await assert.rejects(
    () =>
      submitLead(
        buildLeadSubmission({
          idempotencyKey: requestId,
          need: "Setup",
          business: "Example Co",
          contact: "visitor@example.com",
        }),
        async () =>
          new Response(
            JSON.stringify({
              ok: false,
              code: "MYSTERY_GATEWAY",
              message: "Retry now.",
            }),
            { status: 502 },
          ),
      ),
    (error) =>
      error instanceof LeadSubmissionError &&
      error.code === "DELIVERY_UNCERTAIN" &&
      !error.retryable,
  );
});

test("lead delivery timeout is uncertain and must not be retried automatically", async () => {
  const neverCompletes = (_url, options) =>
    new Promise((_, reject) => {
      options.signal.addEventListener(
        "abort",
        () => reject(new DOMException("Aborted", "AbortError")),
        { once: true },
      );
    });
  await assert.rejects(
    () =>
      submitLead(
        buildLeadSubmission({
          idempotencyKey: requestId,
          need: "Setup",
          business: "Example Co",
          contact: "visitor@example.com",
        }),
        neverCompletes,
        undefined,
        5,
      ),
    (error) =>
      error instanceof LeadSubmissionError &&
      error.code === "DELIVERY_UNCERTAIN" &&
      !error.retryable,
  );
});

test("lead outcome distinguishes team email, confirmation email, and CRM status", () => {
  const outcome = describeLeadOutcome({
    teamNotification: "accepted",
    acknowledgement: "failed",
    crmSync: "failed",
  });
  assert.match(outcome, /team notification was accepted/i);
  assert.match(outcome, /confirmation email could not be confirmed/i);
  assert.match(outcome, /CRM sync could not be confirmed/i);
});

test("email leads notify the team and acknowledge the customer; phone leads only notify the team", async () => {
  const nodemailer = require("nodemailer");
  const original = nodemailer.createTransport;
  const sent = [];
  nodemailer.createTransport = () => ({ async sendMail(mail) { sent.push(mail); return { accepted: [mail.to] }; } });
  try {
    const { sendContactNotification } = loadTypeScript("src/lib/email/mailer.ts");
    const config = { host: "smtp.example.com", port: 587, secure: false, user: "team@example.com", password: "test", from: "team@example.com", recipient: "leads@example.com" };
    const lead = { need: "Test enquiry", business: "QA", location: "Austin, Texas", contact: "visitor@example.com" };
    assert.equal(await sendContactNotification(lead, config), "accepted");
    assert.equal(sent.length, 2);
    assert.equal(sent[0].to, config.recipient);
    assert.equal(sent[0].replyTo, lead.contact);
    assert.match(sent[0].text, /Business location:\nAustin, Texas/);
    assert.equal(sent[1].to, lead.contact);
    assert.equal(sent[1].replyTo, config.recipient);
    assert.match(sent[1].text, /received your enquiry/);
    sent.length = 0;
    assert.equal(await sendContactNotification({ ...lead, contact: "+12025550123" }, config), "not_applicable");
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, config.recipient);
    sent.length = 0;
    nodemailer.createTransport = () => ({ async sendMail(mail) { sent.push(mail); if(sent.length === 2) throw new Error("acknowledgement unavailable"); return {accepted:[mail.to]}; } });
    assert.equal(await sendContactNotification(lead, config), "failed");
    assert.equal(sent.length, 2);
    sent.length = 0;
    nodemailer.createTransport = () => ({ async sendMail(mail) { sent.push(mail); if(sent.length === 2) { const error = new Error("temporary acknowledgement rejection"); error.responseCode = 450; throw error; } return {accepted:[mail.to]}; } });
    assert.equal(await sendContactNotification(lead, config), "accepted");
    assert.equal(sent.length, 3);
    assert.equal(sent.filter(mail => mail.to === config.recipient).length, 1);
    nodemailer.createTransport = () => ({ async sendMail() { throw new Error("team notification unavailable"); } });
    await assert.rejects(
      () => sendContactNotification(lead, config),
      (error) =>
        error.name === "ContactDeliveryError" &&
        error.safeToRetry === false,
    );
    nodemailer.createTransport = () => ({
      async sendMail() {
        const error = new Error("SMTP temporarily rejected the notification.");
        error.responseCode = 451;
        throw error;
      },
    });
    await assert.rejects(
      () => sendContactNotification(lead, config),
      (error) =>
        error.name === "ContactDeliveryError" &&
        error.safeToRetry === true,
    );
  } finally { nodemailer.createTransport = original; }
});
