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
      if (!candidate) throw new Error(`Cannot resolve ${specifier} from ${filename}`);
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

const chunks = JSON.parse(
  fs.readFileSync(
    path.join(root, "generated/knowledge/chunks.json"),
    "utf8",
  ),
);
const { retrieveKnowledge } = loadTypeScript(
  "src/lib/chatbot/retrieval/engine.ts",
);

async function retrieve(query, options, semanticRetriever) {
  return retrieveKnowledge(chunks, query, options, semanticRetriever);
}

test("company questions return the public contact source", async () => {
  const response = await retrieve("What is Solvevare phone number?");

  assert.equal(response.status, "matched");
  assert.equal(response.results[0].sourceUrl, "/contact/");
  assert.equal(response.results[0].documentId, "company:contact");
  assert.match(response.results[0].content, /\(661\) 548-4013/);
});

test("service discovery returns relevant service context", async () => {
  const response = await retrieve("Which service helps with missed calls?");

  assert.ok(
    response.status === "matched" || response.status === "ambiguous",
  );
  assert.ok(
    response.results.some(
      (result) =>
        result.sourceUrl === "/ai-agents/missed-call-text-back/",
    ),
  );
});

test("company overview intent ranks Solvevare overview ahead of offers", async () => {
  for (const query of [
    "What services does Solvevare offer?",
    "What is Solvevare?",
    "Tell me about Solvevare.",
    "What does your company do?",
  ]) {
    const response = await retrieve(query);

    assert.equal(response.status, "matched", query);
    assert.equal(
      response.results[0].documentId,
      "company:overview",
      query,
    );
    assert.equal(response.results[0].sourceUrl, "/", query);
    assert.ok(
      response.results.every((result) => result.type === "company"),
      query,
    );
  }
});

test("application development intent ranks custom software service", async () => {
  const response = await retrieve(
    "What application development services do you offer?",
  );

  assert.equal(response.status, "matched");
  assert.equal(
    response.results[0].sourceUrl,
    "/software/custom-software/",
  );
  assert.equal(response.results[0].serviceGroup, "software");
});

test("specific service questions rank the canonical service", async () => {
  const response = await retrieve("GoHighLevel setup");

  assert.equal(response.results[0].sourceUrl, "/gohighlevel/setup/");
  assert.equal(response.results[0].serviceSlug, "setup");
  assert.equal(response.results[0].serviceGroup, "gohighlevel");
});

test("industry questions rank the industry context", async () => {
  const response = await retrieve("HVAC business services");

  assert.equal(response.results[0].industrySlug, "hvac");
  assert.equal(response.results[0].sourceUrl, "/for/hvac/");
});

test("service × industry questions rank the contextual source", async () => {
  const response = await retrieve("HVAC AI receptionist");

  assert.equal(
    response.results[0].sourceUrl,
    "/ai-agents/receptionist/for/hvac/",
  );
  assert.equal(response.results[0].industrySlug, "hvac");
  assert.equal(response.results[0].serviceSlug, "receptionist");
});

test("FAQ questions preserve the individual question title", async () => {
  const response = await retrieve(
    "Can booking work without a calendar integration?",
  );

  assert.equal(response.results[0].sectionType, "faq");
  assert.equal(
    response.results[0].title,
    "Can booking work without a calendar integration?",
  );
  assert.match(response.results[0].content, /supported calendar/);
});

test("follow-up queries use selected service and industry context", async () => {
  const response = await retrieve("What does it include?", {
    context: {
      serviceSlug: "setup",
      industrySlug: "hvac",
      documentType: "industry",
      sectionType: "feature",
    },
  });

  assert.equal(response.results[0].serviceSlug, "setup");
  assert.equal(response.results[0].industrySlug, "hvac");
  assert.equal(response.selectedContext.serviceSlug, "setup");
  assert.equal(response.selectedContext.serviceGroup, "gohighlevel");
  assert.equal(response.selectedContext.industrySlug, "hvac");
});

test("unscoped GoHighLevel follow-ups only compete with base service chunks", async () => {
  const response = await retrieve(
    "What does it include? setup service features",
    {
      context: {
        serviceSlug: "setup",
        serviceGroup: "gohighlevel",
        documentType: "service",
      },
      filters: {
        serviceSlug: "setup",
        serviceGroup: "gohighlevel",
        documentType: "service",
      },
    },
  );

  assert.equal(response.status, "matched");
  assert.equal(response.results[0].sourceUrl, "/gohighlevel/setup/");
  assert.ok(response.results.every((result) => result.type === "service"));
  assert.ok(response.results.every((result) => !result.industrySlug));
});

test("filters support service, industry, type, and section", async () => {
  const response = await retrieve("GoHighLevel setup", {
    minScore: 0.05,
    filters: {
      serviceSlug: "setup",
      serviceGroup: "gohighlevel",
      industrySlug: "hvac",
      documentType: "industry",
      sectionType: "feature",
    },
  });

  assert.ok(response.results.length > 0);
  for (const result of response.results) {
    assert.equal(result.serviceSlug, "setup");
    assert.equal(result.serviceGroup, "gohighlevel");
    assert.equal(result.industrySlug, "hvac");
    assert.equal(result.type, "industry");
    assert.equal(result.sectionType, "feature");
  }
});

test("empty, unsupported, and low-confidence queries fail safely", async () => {
  const empty = await retrieve("");
  assert.equal(empty.status, "unsupported");
  assert.equal(empty.confidence, "none");
  assert.deepEqual(empty.results, []);

  const unknown = await retrieve("quantum blockchain volcano");
  assert.equal(unknown.status, "unsupported");
  assert.equal(unknown.confidence, "none");
  assert.deepEqual(unknown.results, []);

  const low = await retrieve("sylphic", {
    minScore: 0.9,
  });
  assert.equal(low.status, "unsupported");
  assert.deepEqual(low.results, []);
});

test("ambiguous queries are marked without losing candidates", async () => {
  const response = await retrieve("setup", {
    ambiguousMargin: 0.2,
  });

  assert.equal(response.status, "ambiguous");
  assert.ok(response.results.length >= 2);
});

test("a specific service question stays matched across same-service sections", async () => {
  const response = await retrieve(
    "What does GoHighLevel setup include?",
  );

  assert.equal(response.status, "matched");
  assert.equal(response.results[0].sourceUrl, "/gohighlevel/setup/");
});

test("duplicate equivalent results are suppressed with source relationships", async () => {
  const response = await retrieve(
    "Can you work in an account that is already partly set up?",
  );
  const fingerprints = response.results.map(
    (result) => result.contentFingerprint,
  );

  assert.equal(new Set(fingerprints).size, fingerprints.length);
  assert.ok(
    response.results.some(
      (result) => result.equivalentSources.length > 1,
    ),
  );
  for (const result of response.results) {
    assert.ok(result.equivalentSources.some(
      (source) => source.sourceUrl === result.sourceUrl,
    ));
  }
});

test("source URLs and relevance ranking are deterministic", async () => {
  const first = await retrieve("GoHighLevel setup");
  const second = await retrieve("GoHighLevel setup");

  assert.deepEqual(first, second);
  assert.equal(first.results[0].sourceUrl, "/gohighlevel/setup/");
  assert.ok(first.results[0].score >= first.results[1].score);
  assert.ok(
    first.results.every(
      (result) =>
        result.sourceUrl.startsWith("/") &&
        result.sourceUrl.endsWith("/"),
    ),
  );
});

test("provider-independent semantic interface can be injected", async () => {
  const topChunk = chunks.find(
    (chunk) => chunk.sourceUrl === "/gohighlevel/setup/",
  );
  const fakeSemanticRetriever = {
    async search() {
      return [{ chunkId: topChunk.id, score: 1 }];
    },
  };

  const response = await retrieve(
    "GoHighLevel setup",
    {},
    fakeSemanticRetriever,
  );
  assert.equal(response.results[0].sourceUrl, "/gohighlevel/setup/");
  assert.equal(response.results[0].semanticScore, 1);
});

test("semantic provider rejects invalid scores", async () => {
  const fakeSemanticRetriever = {
    async search() {
      return [{ chunkId: "invalid", score: 2 }];
    },
  };

  await assert.rejects(
    () => retrieve("GoHighLevel setup", {}, fakeSemanticRetriever),
    /invalid score/,
  );
});
