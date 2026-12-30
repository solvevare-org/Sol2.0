/* eslint-disable @typescript-eslint/no-require-imports */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("node:child_process");
const {
  addDuplicateMetadata,
  assertKnowledgeValid,
  compareChunkIds,
  createContentFingerprint,
  generateKnowledge,
  hashJson,
  loadChunkingConfig,
  readKnowledge,
  splitTextByLimit,
  validateKnowledge,
} = require("./lib");

const root = process.cwd();
const defaultChunkingConfig = {
  maxCharacters: 1800,
  minCharacters: 80,
  overlapCharacters: 0,
};

function build(timestamp = "2026-01-01T00:00:00.000Z") {
  return generateKnowledge({ generationTimestamp: timestamp });
}

function cloneCorpus(result) {
  return {
    documents: structuredClone(result.documents),
    chunks: structuredClone(result.chunks),
    manifest: structuredClone(result.manifest),
    sources: result.sources,
    canonicalUrls: result.canonicalUrls,
  };
}

function validationErrors(result) {
  return validateKnowledge(result).errors;
}

function assertValidationError(result, text) {
  const errors = validationErrors(result);
  assert.ok(
    errors.some((error) => error.includes(text)),
    `Expected validation error containing "${text}". Errors: ${errors.join("\n")}`,
  );
}

function temporaryDirectory(t) {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "solvevare-knowledge-"),
  );
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test("knowledge pipeline generates the expected approved corpus", () => {
  const result = build();
  assertKnowledgeValid(result);

  const serviceDocuments = result.documents.filter(
    (document) => document.type === "service",
  );
  const publicIndustryDocuments = result.documents.filter(
    (document) =>
      document.type === "industry" &&
      document.sectionType === "industry-overview",
  );
  const industryServiceDocuments = result.documents.filter(
    (document) =>
      document.type === "industry" &&
      document.sectionType === "industry-service",
  );

  assert.equal(serviceDocuments.length, 42);
  assert.equal(publicIndustryDocuments.length, 12);
  assert.equal(industryServiceDocuments.length, 107);
  assert.equal(
    new Set(
      serviceDocuments.map(
        (document) =>
          `${document.serviceGroup}:${document.serviceSlug}`,
      ),
    ).size,
    42,
  );
  assert.equal(
    new Set(
      publicIndustryDocuments.map((document) => document.industrySlug),
    ).size,
    12,
  );

  const combinations = Object.entries(
    result.sources.industryCombinations,
  ).flatMap(([serviceSlug, industrySlugs]) =>
    industrySlugs.map((industrySlug) => `${serviceSlug}/${industrySlug}`),
  );
  const generatedCombinations = industryServiceDocuments.map(
    (document) => `${document.serviceSlug}/${document.industrySlug}`,
  );
  assert.deepEqual(
    [...generatedCombinations].sort(),
    [...combinations].sort(),
  );
});

test("service FAQs and canonical URLs are preserved", () => {
  const result = build();
  const chunkText = result.chunks.map((chunk) => chunk.content).join("\n");

  for (const service of result.sources.catalog) {
    const content = result.sources.getServicePageContent(service.url);
    assert.ok(content);
    for (const faq of content.faqs) {
      assert.ok(chunkText.includes(faq.question));
      assert.ok(chunkText.includes(faq.answer));
    }
  }

  for (const document of result.documents) {
    assert.ok(result.canonicalUrls.has(document.sourceUrl));
  }
});

test("repeated generation has equivalent content and a stable hash", () => {
  const first = build("2026-01-01T00:00:00.000Z");
  const second = build("2026-01-02T00:00:00.000Z");

  assert.deepEqual(first.documents, second.documents);
  assert.deepEqual(first.chunks, second.chunks);
  assert.equal(first.manifest.contentHash, second.manifest.contentHash);
  assert.equal(
    hashJson({ documents: first.documents, chunks: first.chunks }),
    first.manifest.contentHash,
  );
});

test("generated corpus does not ingest HTML or unsupported pricing", () => {
  const result = build();
  const corpusText = [
    ...result.documents.map((document) => document.content),
    ...result.chunks.map((chunk) => chunk.content),
  ].join("\n");

  assert.ok(
    result.documents.every(
      (document) =>
        !document.sourceFile.includes(".html") &&
        !document.sourceFile.includes(".next"),
    ),
  );
  assert.doesNotMatch(corpusText, /\$\d/);
  assert.doesNotMatch(corpusText, /(?:USD|dollars)\s*\d/i);
});

test("company documents contain only approved extracted source values", () => {
  const result = build();
  const company = Object.fromEntries(
    result.documents
      .filter((document) => document.type === "company")
      .map((document) => [document.id, document.content]),
  );

  assert.match(
    company["company:overview"],
    /Solvevare brings GoHighLevel, AI agents, marketing, software, and cloud work/,
  );
  assert.match(company["company:identity"], /Solvevare LLC/);
  assert.match(company["company:identity"], /https:\/\/solvevare\.com\//);
  assert.match(company["company:contact"], /\(661\) 548-4013/);
  assert.match(company["company:contact"], /Karachi, 75300, Pakistan/);
});

test("intentional cross-document reuse preserves source relationships", () => {
  const result = build();
  const fingerprint = result.chunks.find(
    (chunk) =>
      chunk.duplicateScope === "intentional-cross-document",
  ).contentFingerprint;
  const group = result.chunks.filter(
    (chunk) => chunk.contentFingerprint === fingerprint,
  );

  assert.ok(group.length > 1);
  assert.equal(new Set(group.map((chunk) => chunk.documentId)).size > 1, true);
  for (const chunk of group) {
    assert.equal(chunk.duplicateScope, "intentional-cross-document");
    assert.deepEqual(
      chunk.equivalentChunkIds,
      group.map((item) => item.id).sort(compareChunkIds),
    );
    assert.deepEqual(
      chunk.equivalentDocumentIds,
      [...new Set(group.map((item) => item.documentId))].sort(),
    );
    assert.ok(result.canonicalUrls.has(chunk.sourceUrl));
  }
});

test("same-document duplicate content is rejected", () => {
  const result = cloneCorpus(build());
  const source = result.chunks.find(
    (chunk) => chunk.documentId === "service:gohighlevel:setup",
  );
  const duplicate = {
    ...source,
    id: "chunk:service:gohighlevel:setup:999",
  };
  result.chunks = addDuplicateMetadata([...result.chunks, duplicate]);

  assertValidationError(result, "Same-document duplicate chunk content");
});

test("duplicate document IDs are rejected", () => {
  const result = cloneCorpus(build());
  result.documents[1].id = result.documents[0].id;
  assertValidationError(result, "Duplicate document ID");
});

test("duplicate chunk IDs are rejected", () => {
  const result = cloneCorpus(build());
  result.chunks[1].id = result.chunks[0].id;
  assertValidationError(result, "Duplicate chunk ID");
});

test("empty document content is rejected", () => {
  const result = cloneCorpus(build());
  result.documents[0].content = " ";
  assertValidationError(result, "empty content");
});

test("empty chunk content is rejected", () => {
  const result = cloneCorpus(build());
  result.chunks[0].content = " ";
  assertValidationError(result, "empty content");
});

test("missing and non-canonical document URLs are rejected", () => {
  const missing = cloneCorpus(build());
  missing.documents[0].sourceUrl = "";
  assertValidationError(missing, "has no source URL");

  const invalid = cloneCorpus(build());
  invalid.documents[0].sourceUrl = "/not-canonical/";
  assertValidationError(invalid, "non-canonical source URL");
});

test("non-canonical chunk URLs are rejected", () => {
  const result = cloneCorpus(build());
  result.chunks[0].sourceUrl = "/not-canonical/";
  assertValidationError(result, "non-canonical source URL");
});

test("broken document references are rejected", () => {
  const result = cloneCorpus(build());
  result.chunks[0].documentId = "missing-document";
  assertValidationError(result, "invalid parent document");
});

test("broken chunk metadata relationships are rejected", () => {
  const result = cloneCorpus(build());
  result.chunks[0].serviceSlug = "not-a-service";
  assertValidationError(result, "mismatched serviceSlug metadata");
});

test("missing required chunk metadata is rejected", () => {
  const result = cloneCorpus(build());
  delete result.chunks.find(
    (chunk) => chunk.documentId === "service:gohighlevel:setup",
  ).serviceSlug;
  assertValidationError(result, "mismatched serviceSlug metadata");
});

test("chunk source URLs must match their parent document", () => {
  const result = cloneCorpus(build());
  result.chunks[0].sourceUrl = result.documents[1].sourceUrl;
  assertValidationError(result, "mismatched sourceUrl metadata");
});

test("broken chunk relationships are rejected", () => {
  const result = cloneCorpus(build());
  result.chunks[0].relatedUrls = ["/not-canonical/"];
  assertValidationError(result, "broken relationship");
});

test("missing source files are rejected", () => {
  const result = cloneCorpus(build());
  result.documents[0].sourceFile = "src/missing-source.ts";
  assertValidationError(result, "missing source file");
});

test("missing chunk source files are rejected", () => {
  const result = cloneCorpus(build());
  result.chunks[0].sourceFile = "src/missing-chunk-source.ts";
  assertValidationError(result, "missing source file");
});

test("invalid document types and section types are rejected", () => {
  const result = cloneCorpus(build());
  result.documents[0].type = "invalid";
  result.documents[0].sectionType = "invalid";
  assertValidationError(result, "unsupported type");
  assertValidationError(result, "no section type");
});

test("manifest count mismatch is rejected", () => {
  const result = cloneCorpus(build());
  result.manifest.totalDocuments += 1;
  assertValidationError(result, "document total does not match");
});

test("manifest hash mismatch is rejected", () => {
  const result = cloneCorpus(build());
  result.manifest.contentHash = "invalid";
  assertValidationError(result, "content hash");
});

test("malformed JSON and missing generated files fail reading", (t) => {
  const directory = temporaryDirectory(t);
  fs.writeFileSync(path.join(directory, "documents.json"), "{");
  assert.throws(() => readKnowledge(directory), SyntaxError);

  const missingDirectory = temporaryDirectory(t);
  assert.throws(() => readKnowledge(missingDirectory), /ENOENT/);
});

test("validate script exits non-zero for malformed generated JSON", (t) => {
  const directory = temporaryDirectory(t);
  fs.writeFileSync(path.join(directory, "documents.json"), "{");
  fs.writeFileSync(path.join(directory, "chunks.json"), "[]");
  fs.writeFileSync(path.join(directory, "manifest.json"), "{}");

  const result = spawnSync(
    process.execPath,
    [path.resolve(root, "scripts/chatbot-knowledge/validate.js")],
    {
      cwd: root,
      env: {
        ...process.env,
        KNOWLEDGE_OUTPUT_DIRECTORY: directory,
      },
      encoding: "utf8",
    },
  );

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /SyntaxError|JSON/);
});

test("zero overlap preserves the current text behavior", () => {
  const text = "alpha beta gamma delta epsilon zeta";
  const chunks = splitTextByLimit(text, 18, 0);

  assert.deepEqual(chunks, ["alpha beta gamma", "delta epsilon zeta"]);
  assert.equal(chunks.join(" "), text);
});

test("non-zero overlap preserves context and respects maximum size", () => {
  const text =
    "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda";
  const chunks = splitTextByLimit(text, 18, 5);

  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 18));
  assert.ok(chunks[1].startsWith("gamma"));
  assert.ok(chunks[1].includes("delta"));
});

test("overlap does not create infinite loops or oversized chunks", () => {
  const text = "word ".repeat(100).trim();
  const chunks = splitTextByLimit(text, 50, 20);

  assert.ok(chunks.length > 10);
  assert.ok(chunks.every((chunk) => chunk.length <= 50));
});

test("invalid overlap configurations are rejected", () => {
  assert.throws(
    () =>
      loadChunkingConfig(defaultChunkingConfig, {
        KNOWLEDGE_CHUNK_OVERLAP_CHARACTERS: "-1",
      }),
    /cannot be negative/,
  );
  assert.throws(
    () =>
      loadChunkingConfig(defaultChunkingConfig, {
        KNOWLEDGE_CHUNK_OVERLAP_CHARACTERS: "1.5",
      }),
    /must be an integer/,
  );
  assert.throws(
    () =>
      loadChunkingConfig(defaultChunkingConfig, {
        KNOWLEDGE_CHUNK_OVERLAP_CHARACTERS: "1800",
      }),
    /smaller than the maximum/,
  );
  assert.throws(
    () => splitTextByLimit("alpha beta", 10, 10),
    /smaller than the maximum/,
  );
});

test("FAQ chunks use the individual question as their title", () => {
  const result = build();
  const faq = result.chunks.find(
    (chunk) =>
      chunk.documentId === "service:gohighlevel:setup" &&
      chunk.sectionType === "faq",
  );
  const question = faq.content.match(/^###\s+(.+)$/m)[1];

  assert.equal(faq.title, question);
});

test("chunk IDs are sorted with numeric sequence ordering", () => {
  const result = build();
  const setupChunks = result.chunks
    .filter(
      (chunk) => chunk.documentId === "service:gohighlevel:setup",
    )
    .map((chunk) => chunk.id);
  const sequence = setupChunks.map((id) =>
    Number(id.match(/:(\d+)$/)[1]),
  );

  assert.deepEqual(sequence, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  assert.ok(compareChunkIds("chunk:test:2", "chunk:test:10") < 0);
});

test("content fingerprints are stable for normalized whitespace", () => {
  const first = createContentFingerprint("Alpha   beta\n gamma");
  const second = createContentFingerprint("alpha beta gamma");
  assert.equal(first, second);
});
