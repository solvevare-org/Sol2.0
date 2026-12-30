/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ts = require("typescript");

const root = process.cwd();
const moduleCache = new Map();
const CONTENT_VERSION = "phase-1-v1";
const SOURCE_FILES = [
  "src/content/services/catalog.ts",
  "src/content/services/pages.ts",
  "src/content/services/groups.ts",
  "src/content/industries/industries.ts",
  "src/content/industries/combinations.ts",
  "src/content/locations/locations.ts",
  "src/content/locations/tiers.ts",
  "src/app/page.tsx",
  "src/app/layout.tsx",
  "src/components/SiteFooter.tsx",
  "src/lib/chatbot/knowledge/schema.ts",
];

function loadTypeScript(relativePath) {
  const filename = path.resolve(root, relativePath);
  if (moduleCache.has(filename)) return moduleCache.get(filename);

  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const loadedModule = { exports: {} };
  moduleCache.set(filename, loadedModule.exports);

  const localRequire = (specifier) => {
    if (specifier.startsWith("@/")) {
      return loadTypeScript(path.join("src", `${specifier.slice(2)}.ts`));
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

function readSource(relativePath) {
  return fs.readFileSync(path.resolve(root, relativePath), "utf8");
}

function extractApprovedPattern(source, pattern, sourceFile, label) {
  const match = source.match(pattern);
  if (!match) {
    throw new Error(`Missing approved ${label} in ${sourceFile}.`);
  }
  return match[1] ?? match[0];
}

function extractQuotedProperty(source, property, sourceFile) {
  const escapedProperty = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return extractApprovedPattern(
    source,
    new RegExp(
      `\\b${escapedProperty}\\s*:\\s*[\"']([^\"']+)[\"']`,
    ),
    sourceFile,
    `${property} property`,
  );
}

function hashJson(value) {
  return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function normalizeChunkContent(value) {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

function createContentFingerprint(value) {
  return crypto
    .createHash("sha256")
    .update(normalizeChunkContent(value))
    .digest("hex");
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function countByType(items) {
  const counts = { company: 0, service: 0, industry: 0, location: 0 };
  for (const item of items) {
    if (Object.hasOwn(counts, item.type)) counts[item.type] += 1;
  }
  return counts;
}

function loadKnowledgeSources() {
  const catalogModule = loadTypeScript("src/content/services/catalog.ts");
  const pagesModule = loadTypeScript("src/content/services/pages.ts");
  const groupsModule = loadTypeScript("src/content/services/groups.ts");
  const industriesModule = loadTypeScript("src/content/industries/industries.ts");
  const combinationsModule = loadTypeScript("src/content/industries/combinations.ts");
  const locationsModule = loadTypeScript("src/content/locations/locations.ts");
  const tiersModule = loadTypeScript("src/content/locations/tiers.ts");
  const schemaModule = loadTypeScript("src/lib/chatbot/knowledge/schema.ts");

  return {
    catalog: catalogModule.serviceCatalog,
    serviceGroups: groupsModule.serviceGroups,
    getServicePageContent: pagesModule.getServicePageContent,
    industryRegistry: industriesModule.industryRegistry,
    getIndustryProfile: industriesModule.getIndustryProfile,
    getIndustryServicePageContent:
      industriesModule.getIndustryServicePageContent,
    industryCombinations: combinationsModule.industryCombinations,
    locationStates: locationsModule.locationStates,
    locationTierA: tiersModule.locationTierA,
    locationTierB: tiersModule.locationTierB,
    defaultChunkingConfig:
      schemaModule.DEFAULT_KNOWLEDGE_CHUNKING_CONFIG,
    knowledgeDocumentTypes: schemaModule.KNOWLEDGE_DOCUMENT_TYPES,
    knowledgeSectionTypes: schemaModule.KNOWLEDGE_SECTION_TYPES,
  };
}

function loadChunkingConfig(defaultConfig, environment = process.env) {
  const readInteger = (name, fallback) => {
    const raw = environment[name];
    if (raw === undefined || raw === "") return fallback;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed)) {
      throw new Error(`${name} must be an integer.`);
    }
    return parsed;
  };

  const config = {
    maxCharacters: readInteger(
      "KNOWLEDGE_CHUNK_MAX_CHARACTERS",
      defaultConfig.maxCharacters,
    ),
    minCharacters: readInteger(
      "KNOWLEDGE_CHUNK_MIN_CHARACTERS",
      defaultConfig.minCharacters,
    ),
    overlapCharacters: readInteger(
      "KNOWLEDGE_CHUNK_OVERLAP_CHARACTERS",
      defaultConfig.overlapCharacters,
    ),
  };

  if (config.maxCharacters < 300) {
    throw new Error("KNOWLEDGE_CHUNK_MAX_CHARACTERS must be at least 300.");
  }
  if (config.minCharacters < 40) {
    throw new Error("KNOWLEDGE_CHUNK_MIN_CHARACTERS must be at least 40.");
  }
  if (config.minCharacters > config.maxCharacters) {
    throw new Error(
      "KNOWLEDGE_CHUNK_MIN_CHARACTERS cannot exceed the maximum.",
    );
  }
  if (config.overlapCharacters < 0) {
    throw new Error("KNOWLEDGE_CHUNK_OVERLAP_CHARACTERS cannot be negative.");
  }
  if (config.overlapCharacters >= config.maxCharacters) {
    throw new Error(
      "KNOWLEDGE_CHUNK_OVERLAP_CHARACTERS must be smaller than the maximum.",
    );
  }

  return config;
}

function createCompanyDocuments() {
  const pageSource = readSource("src/app/page.tsx");
  const layoutSource = readSource("src/app/layout.tsx");
  const footerSource = readSource("src/components/SiteFooter.tsx");

  const overviewSentence = extractApprovedPattern(
    pageSource,
    /Solvevare brings GoHighLevel, AI agents, marketing, software, and cloud work into one practical system\./,
    "src/app/page.tsx",
    "company overview sentence",
  );
  const websiteDescription = extractQuotedProperty(
    layoutSource,
    "description",
    "src/app/layout.tsx",
  );
  const identityName = extractQuotedProperty(
    layoutSource,
    "name",
    "src/app/layout.tsx",
  );
  const websiteUrl = extractQuotedProperty(
    layoutSource,
    "url",
    "src/app/layout.tsx",
  );
  const telephone = extractQuotedProperty(
    layoutSource,
    "telephone",
    "src/app/layout.tsx",
  );
  const email = extractQuotedProperty(
    layoutSource,
    "email",
    "src/app/layout.tsx",
  );
  const addressRegion = extractQuotedProperty(
    layoutSource,
    "addressRegion",
    "src/app/layout.tsx",
  );
  const addressCountry = extractQuotedProperty(
    layoutSource,
    "addressCountry",
    "src/app/layout.tsx",
  );
  const officeAddress = extractApprovedPattern(
    footerSource,
    /5th Floor, Office 507, Block-14, Mashriq Centre, Gulshan-e-Iqbal, Karachi, 75300, Pakistan\./,
    "src/components/SiteFooter.tsx",
    "Karachi office address",
  );
  const registration = extractApprovedPattern(
    footerSource,
    /© 2026 Solvevare LLC · Registered in Wyoming, USA/,
    "src/components/SiteFooter.tsx",
    "registration statement",
  );
  const primaryPhone = extractApprovedPattern(
    footerSource,
    /\(661\) 548-4013/,
    "src/components/SiteFooter.tsx",
    "primary phone",
  );
  const secondaryPhone = extractApprovedPattern(
    footerSource,
    /\+92 339 0102679/,
    "src/components/SiteFooter.tsx",
    "secondary phone",
  );
  const contactEmail = extractApprovedPattern(
    footerSource,
    /info@solvevare\.com/,
    "src/components/SiteFooter.tsx",
    "contact email",
  );

  return [
    {
      id: "company:overview",
      type: "company",
      title: "Solvevare company overview",
      content: [
        "## Overview",
        "### Solvevare",
        overviewSentence,
        `Website description: ${websiteDescription}`,
      ].join("\n"),
      sourceUrl: "/",
      sourceFile: "src/app/page.tsx",
      sourceFiles: ["src/app/page.tsx", "src/app/layout.tsx"],
      sectionType: "company-overview",
      relatedUrls: ["/services/", "/contact/"],
      contentVersion: CONTENT_VERSION,
    },
    {
      id: "company:identity",
      type: "company",
      title: "Solvevare business identity",
      content: [
        "## Identity",
        `### ${identityName}`,
        `Website: ${websiteUrl}`,
        `Telephone: ${telephone}`,
        `Email: ${email}`,
        `Registered region: ${addressRegion}`,
        `Country: ${addressCountry}`,
      ].join("\n"),
      sourceUrl: "/",
      sourceFile: "src/app/layout.tsx",
      sourceFiles: ["src/app/layout.tsx"],
      sectionType: "company-identity",
      relatedUrls: ["/"],
      contentVersion: CONTENT_VERSION,
    },
    {
      id: "company:contact",
      type: "company",
      title: "Solvevare contact information",
      content: [
        "## Contact",
        "### Karachi Office",
        officeAddress,
        `Phone: ${primaryPhone}`,
        `Phone: ${secondaryPhone}`,
        `Email: ${contactEmail}`,
        registration,
      ].join("\n"),
      sourceUrl: "/contact/",
      sourceFile: "src/components/SiteFooter.tsx",
      sourceFiles: ["src/components/SiteFooter.tsx"],
      sectionType: "company-contact",
      relatedUrls: ["/contact/", "/services/"],
      contentVersion: CONTENT_VERSION,
    },
  ];
}

function buildServiceContent(content) {
  const lines = [
    "## Overview",
    `### ${content.headline}`,
    content.introduction,
    `Example: ${content.example}`,
    `Primary keyword: ${content.primaryKeyword}`,
    `Meta description: ${content.metaDescription}`,
    "",
    "## Problems solved",
  ];

  content.problemPairs.forEach((pair, index) => {
    lines.push(
      "",
      `### Problem ${index + 1}`,
      `Today: ${pair.today}`,
      `After: ${pair.after}`,
    );
  });

  lines.push("", "## Features and benefits");
  content.features.forEach((feature) => {
    lines.push("", `### ${feature.title}`, feature.benefit);
  });

  lines.push("", "## Implementation steps");
  content.steps.forEach((step, index) => {
    lines.push("", `### Step ${index + 1}: ${step.title}`, step.description);
  });

  lines.push("", "## FAQs");
  content.faqs.forEach((faq) => {
    lines.push("", `### ${faq.question}`, faq.answer);
  });

  return lines.join("\n");
}

function createServiceDocuments(sources) {
  return sources.catalog.map((service) => {
    const content = sources.getServicePageContent(service.url);
    if (!content) {
      throw new Error(`Missing service page content for ${service.url}.`);
    }

    return {
      id: `service:${service.group}:${service.slug}`,
      type: "service",
      title: content.seoTitle,
      content: buildServiceContent(content),
      sourceUrl: service.url,
      sourceFile: "src/content/services/pages.ts",
      sourceFiles: [
        "src/content/services/catalog.ts",
        "src/content/services/pages.ts",
      ],
      serviceSlug: service.slug,
      serviceGroup: service.group,
      sectionType: "overview",
      relatedUrls: content.relatedUrls,
      contentVersion: CONTENT_VERSION,
    };
  });
}

function buildIndustryOverviewContent(industry) {
  const lines = [
    "## Overview",
    `### ${industry.hubHeadline}`,
    industry.hubDescription,
    `Buyer moment: ${industry.buyerMoment}`,
    `Workflow: ${industry.workflow}`,
    `Example start: ${industry.exampleStart}`,
    `Key details: ${industry.keyDetails}`,
    "",
    "## Features and benefits",
    `### ${industry.feature.title}`,
    industry.feature.benefit,
    "",
    "## Problems solved",
  ];

  industry.problems.forEach((problem, index) => {
    lines.push(
      "",
      `### Problem ${index + 1}`,
      `Today: ${problem.today}`,
      `After: ${problem.after}`,
    );
  });

  lines.push(
    "",
    "## FAQs",
    `### ${industry.faq.question}`,
    industry.faq.answer,
  );

  return lines.join("\n");
}

function createIndustryDocuments(sources) {
  return sources.industryRegistry.map((industry) => ({
    id: `industry:${industry.slug}`,
    type: "industry",
    title: `${industry.name} Business Services`,
    content: buildIndustryOverviewContent(industry),
    sourceUrl: `/for/${industry.slug}/`,
    sourceFile: "src/content/industries/industries.ts",
    sourceFiles: [
      "src/content/industries/industries.ts",
      "src/content/industries/combinations.ts",
    ],
    industrySlug: industry.slug,
    industryName: industry.name,
    sectionType: "industry-overview",
    relatedUrls: [],
    contentVersion: CONTENT_VERSION,
  }));
}

function buildIndustryServiceContent(content) {
  const lines = [
    "## Overview",
    `### ${content.headline}`,
    content.introduction,
    `Example: ${content.example}`,
    `Primary keyword: ${content.primaryKeyword}`,
    `Meta description: ${content.metaDescription}`,
    "",
    "## Problems solved",
  ];

  content.problemPairs.forEach((pair, index) => {
    lines.push(
      "",
      `### Problem ${index + 1}`,
      `Today: ${pair.today}`,
      `After: ${pair.after}`,
    );
  });

  lines.push("", "## Features and benefits");
  content.features.forEach((feature) => {
    lines.push("", `### ${feature.title}`, feature.benefit);
  });

  lines.push("", "## Implementation steps");
  content.steps.forEach((step, index) => {
    lines.push("", `### Step ${index + 1}: ${step.title}`, step.description);
  });

  lines.push("", "## FAQs");
  content.faqs.forEach((faq) => {
    lines.push("", `### ${faq.question}`, faq.answer);
  });

  return lines.join("\n");
}

function createIndustryServiceDocuments(sources) {
  const documents = [];
  const serviceSlugs = Object.keys(sources.industryCombinations).sort();

  for (const serviceSlug of serviceSlugs) {
    const service = sources.catalog.find(
      (item) => item.slug === serviceSlug,
    );
    if (!service) {
      throw new Error(
        `Industry combination references missing service: ${serviceSlug}.`,
      );
    }

    for (const industrySlug of [...sources.industryCombinations[serviceSlug]].sort()) {
      const industry = sources.getIndustryProfile(industrySlug);
      if (!industry) {
        throw new Error(
          `Industry combination references missing profile: ${industrySlug}.`,
        );
      }
      const content = sources.getIndustryServicePageContent(service, industry);
      if (!content) {
        throw new Error(
          `Missing industry service content: ${serviceSlug}/${industrySlug}.`,
        );
      }

      documents.push({
        id: `industry-service:${service.group}:${service.slug}:${industry.slug}`,
        type: "industry",
        title: content.seoTitle,
        content: buildIndustryServiceContent(content),
        sourceUrl: `/${service.group}/${service.slug}/for/${industry.slug}/`,
        sourceFile: "src/content/industries/industries.ts",
        sourceFiles: [
          "src/content/services/catalog.ts",
          "src/content/services/pages.ts",
          "src/content/industries/industries.ts",
          "src/content/industries/combinations.ts",
        ],
        serviceSlug: service.slug,
        serviceGroup: service.group,
        industrySlug: industry.slug,
        industryName: industry.name,
        sectionType: "industry-service",
        relatedUrls: content.relatedUrls,
        contentVersion: CONTENT_VERSION,
      });
    }
  }

  return documents;
}

function createCanonicalUrlSet(sources) {
  const urls = new Set([
    "/",
    "/contact/",
    "/services/",
    ...sources.serviceGroups.map((group) => `/${group.slug}/`),
    ...sources.catalog.map((service) => service.url),
    ...sources.industryRegistry.map((industry) => `/for/${industry.slug}/`),
  ]);

  for (const [serviceSlug, industrySlugs] of Object.entries(
    sources.industryCombinations,
  )) {
    const service = sources.catalog.find((item) => item.slug === serviceSlug);
    if (!service) continue;
    for (const industrySlug of industrySlugs) {
      urls.add(`/${service.group}/${service.slug}/for/${industrySlug}/`);
    }
  }

  for (const state of sources.locationStates) {
    urls.add(`/locations/${state.slug}/`);
    for (const city of state.cities) {
      urls.add(`/locations/${state.slug}/${city.slug}/`);
    }
    for (const service of sources.catalog) {
      if (
        sources.locationTierA.has(service.slug) ||
        sources.locationTierB.has(service.slug)
      ) {
        urls.add(`/${service.group}/${service.slug}/${state.slug}/`);
      }
      if (sources.locationTierA.has(service.slug)) {
        for (const city of state.cities) {
          urls.add(
            `/${service.group}/${service.slug}/${state.slug}/${city.slug}/`,
          );
        }
      }
    }
  }

  return urls;
}

function mapSectionType(document, heading) {
  if (document.type === "company") return document.sectionType;
  if (heading === "Overview") return "overview";
  if (heading === "Problems solved") return "problem";
  if (heading === "Features and benefits") return "feature";
  if (heading === "Implementation steps") return "implementation-step";
  if (heading === "FAQs") return "faq";
  return document.sectionType;
}

function parseSemanticBlocks(document) {
  const lines = document.content.split("\n");
  const blocks = [];
  let sectionHeading = "";
  let sectionType = document.sectionType;
  let currentLines = [];
  let blockStarted = false;

  const flush = () => {
    const content = currentLines.join("\n").trim();
    if (content && content !== sectionHeading) {
      const headingMatch =
        sectionType === "faq"
          ? content.match(/^###\s+(.+)/m)
          : content.match(/^#{2,3}\s+(.+)/m);
      blocks.push({
        content,
        sectionType,
        heading: headingMatch ? headingMatch[1].trim() : document.title,
      });
    }
    currentLines = [];
    blockStarted = false;
  };

  for (const line of lines) {
    if (line.startsWith("## ")) {
      flush();
      sectionHeading = line;
      sectionType = mapSectionType(document, line.slice(3).trim());
      currentLines = [line];
      continue;
    }
    if (line.startsWith("### ")) {
      if (blockStarted) flush();
      if (currentLines.length === 0) currentLines = [sectionHeading];
      currentLines.push(line);
      blockStarted = true;
      continue;
    }
    if (line.trim()) {
      if (currentLines.length === 0) currentLines = [sectionHeading];
      currentLines.push(line);
      blockStarted = true;
    }
  }
  flush();

  return blocks;
}

function findSplitBoundary(text, maximum) {
  let splitAt = text.lastIndexOf("\n\n", maximum);
  if (splitAt < 0) {
    const sentencePattern = /[.!?](?:["')\]]*)?(?:\s+|$)/g;
    let match;
    while ((match = sentencePattern.exec(text.slice(0, maximum + 1)))) {
      const boundary = match.index + match[0].length;
      if (boundary <= maximum) splitAt = boundary;
    }
  }
  if (splitAt < 0) splitAt = text.lastIndexOf(" ", maximum);
  if (splitAt < 0) splitAt = maximum;
  return splitAt;
}

function getOverlapSuffix(text, overlapCharacters) {
  if (overlapCharacters <= 0 || text.length <= overlapCharacters) {
    return overlapCharacters > 0 ? text.trim() : "";
  }

  let start = text.length - overlapCharacters;
  const nextWhitespace = text.slice(start).search(/\s/);
  if (nextWhitespace >= 0) start += nextWhitespace + 1;
  return text.slice(start).trim();
}

function splitTextByLimit(text, maximum, overlapCharacters = 0) {
  if (overlapCharacters < 0 || overlapCharacters >= maximum) {
    throw new Error(
      "Chunk overlap must be non-negative and smaller than the maximum.",
    );
  }
  if (text.length <= maximum) return [text];

  const pieces = [];
  let remaining = text.trim();
  while (remaining.length > maximum) {
    const splitAt = findSplitBoundary(remaining, maximum);
    if (splitAt <= 0) {
      throw new Error("Unable to find a forward chunk boundary.");
    }

    const piece = remaining.slice(0, splitAt).trim();
    const tail = remaining.slice(splitAt).trim();
    pieces.push(piece);
    if (!tail) break;

    const overlap = getOverlapSuffix(piece, overlapCharacters);
    remaining = overlap ? `${overlap}\n${tail}` : tail;
  }
  if (remaining) pieces.push(remaining);
  return pieces;
}

function splitBlock(block, config) {
  if (block.content.length <= config.maxCharacters) return [block.content];
  if (block.sectionType === "faq") {
    throw new Error(
      `FAQ chunk exceeds the configured maximum (${block.heading}).`,
    );
  }

  const lines = block.content.split("\n");
  const headingLines = [];
  let bodyStart = 0;
  while (
    bodyStart < lines.length &&
    (lines[bodyStart].startsWith("## ") ||
      lines[bodyStart].startsWith("### "))
  ) {
    headingLines.push(lines[bodyStart]);
    bodyStart += 1;
  }
  const heading = headingLines.join("\n");
  const body = lines.slice(bodyStart).join("\n").trim();
  const available = config.maxCharacters - heading.length - 1;
  if (available < 100) {
    throw new Error(
      `Chunk maximum is too small for heading: ${block.heading}.`,
    );
  }
  if (
    config.overlapCharacters >= available &&
    body.length > available
  ) {
    throw new Error(
      `Chunk overlap is too large for heading: ${block.heading}.`,
    );
  }

  return splitTextByLimit(body, available, config.overlapCharacters).map(
    (piece) => `${heading}\n${piece}`,
  );
}

function compareChunkIds(left, right) {
  const leftMatch = left.match(/^(.*):(\d+)$/);
  const rightMatch = right.match(/^(.*):(\d+)$/);
  if (!leftMatch || !rightMatch || leftMatch[1] !== rightMatch[1]) {
    return left.localeCompare(right);
  }
  return Number(leftMatch[2]) - Number(rightMatch[2]);
}

function addDuplicateMetadata(chunks) {
  const groups = new Map();
  for (const chunk of chunks) {
    const fingerprint = createContentFingerprint(chunk.content);
    const group = groups.get(fingerprint) ?? [];
    group.push(chunk);
    groups.set(fingerprint, group);
  }

  return chunks.map((chunk) => {
    const fingerprint = createContentFingerprint(chunk.content);
    const group = groups.get(fingerprint);
    const sameDocumentCount = group.filter(
      (item) => item.documentId === chunk.documentId,
    ).length;
    const duplicateScope =
      group.length === 1
        ? "unique"
        : sameDocumentCount > 1
          ? "same-document"
          : "intentional-cross-document";

    return {
      ...chunk,
      contentFingerprint: fingerprint,
      duplicateScope,
      equivalentChunkIds: group
        .map((item) => item.id)
        .sort(compareChunkIds),
      equivalentDocumentIds: [
        ...new Set(group.map((item) => item.documentId)),
      ].sort(),
    };
  });
}

function chunkDocument(document, config) {
  const blocks = parseSemanticBlocks(document);
  const chunks = [];

  for (const block of blocks) {
    const pieces = splitBlock(block, config);
    for (const content of pieces) {
      if (content.length < config.minCharacters && block.sectionType !== "faq") {
        const previous = chunks[chunks.length - 1];
        if (
          previous &&
          previous.sectionType === block.sectionType &&
          previous.content.length + content.length + 2 <= config.maxCharacters
        ) {
          previous.content = `${previous.content}\n\n${content}`;
          continue;
        }
      }
      chunks.push({
        content,
        sectionType: block.sectionType,
        heading: block.heading,
      });
    }
  }

  return chunks.map((chunk, index) => ({
    id: `chunk:${document.id}:${index + 1}`,
    documentId: document.id,
    type: document.type,
    title: chunk.heading,
    content: chunk.content,
    sourceUrl: document.sourceUrl,
    sourceFile: document.sourceFile,
    ...(document.sourceFiles ? { sourceFiles: document.sourceFiles } : {}),
    ...(document.serviceSlug
      ? { serviceSlug: document.serviceSlug }
      : {}),
    ...(document.serviceGroup
      ? { serviceGroup: document.serviceGroup }
      : {}),
    ...(document.industrySlug
      ? { industrySlug: document.industrySlug }
      : {}),
    ...(document.industryName
      ? { industryName: document.industryName }
      : {}),
    ...(document.stateSlug ? { stateSlug: document.stateSlug } : {}),
    ...(document.stateName ? { stateName: document.stateName } : {}),
    ...(document.citySlug ? { citySlug: document.citySlug } : {}),
    ...(document.cityName ? { cityName: document.cityName } : {}),
    sectionType: chunk.sectionType,
    relatedUrls: document.relatedUrls,
    contentVersion: document.contentVersion,
  }));
}

function generateKnowledge(options = {}) {
  const sources = loadKnowledgeSources();
  const config = loadChunkingConfig(sources.defaultChunkingConfig);
  const documents = [
    ...createCompanyDocuments(),
    ...createServiceDocuments(sources),
    ...createIndustryDocuments(sources),
    ...createIndustryServiceDocuments(sources),
  ].sort((left, right) => left.id.localeCompare(right.id));

  const chunks = addDuplicateMetadata(
    documents
    .flatMap((document) => chunkDocument(document, config))
    .sort((left, right) => compareChunkIds(left.id, right.id)),
  );

  const contentHash = hashJson({ documents, chunks });
  const manifest = {
    schemaVersion: "phase-1-v1",
    generationTimestamp:
      options.generationTimestamp ?? new Date().toISOString(),
    contentVersion: `phase-1-v1-${contentHash.slice(0, 12)}`,
    contentHash,
    sourceFiles: [...SOURCE_FILES],
    totalDocuments: documents.length,
    totalChunks: chunks.length,
    documentCountsByCategory: countByType(documents),
    chunkCountsByCategory: countByType(chunks),
    expectedCounts: {
      company: 3,
      service: 42,
      industry: 119,
      location: 0,
      total: 164,
    },
    chunkingConfig: config,
    duplicateContentSummary: summarizeDuplicateContent(chunks),
  };

  return {
    documents,
    chunks,
    manifest,
    sources,
    canonicalUrls: createCanonicalUrlSet(sources),
  };
}

function getActualCounts(items) {
  return countByType(items);
}

function summarizeDuplicateContent(chunks) {
  const groups = new Map();
  for (const chunk of chunks) {
    const group = groups.get(chunk.contentFingerprint) ?? [];
    group.push(chunk);
    groups.set(chunk.contentFingerprint, group);
  }

  let intentionalCrossDocumentGroups = 0;
  let sameDocumentDuplicateGroups = 0;
  let fingerprintGroups = 0;
  for (const group of groups.values()) {
    if (group.length <= 1) continue;
    fingerprintGroups += 1;
    const documentCounts = new Map();
    for (const chunk of group) {
      documentCounts.set(
        chunk.documentId,
        (documentCounts.get(chunk.documentId) ?? 0) + 1,
      );
    }
    if ([...documentCounts.values()].some((count) => count > 1)) {
      sameDocumentDuplicateGroups += 1;
    } else if (documentCounts.size > 1) {
      intentionalCrossDocumentGroups += 1;
    }
  }

  return {
    fingerprintGroups,
    intentionalCrossDocumentGroups,
    sameDocumentDuplicateGroups,
  };
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function sameStringArray(left, right) {
  return (
    Array.isArray(left) &&
    Array.isArray(right) &&
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

function sameOptionalStringArray(left, right) {
  if (left === undefined && right === undefined) return true;
  return sameStringArray(left, right);
}

function validateSourceFiles(sourceFiles, fail, label) {
  if (sourceFiles === undefined) return;
  if (!Array.isArray(sourceFiles)) {
    fail(`${label} sourceFiles must be an array.`);
    return;
  }
  for (const sourceFile of sourceFiles) {
    if (!isNonEmptyString(sourceFile)) {
      fail(`${label} has an empty sourceFiles entry.`);
    } else if (!fs.existsSync(path.resolve(root, sourceFile))) {
      fail(`${label} references a missing source file: ${sourceFile}.`);
    }
  }
}

function validateKnowledge({
  documents,
  chunks,
  manifest,
  sources,
  canonicalUrls,
}) {
  const errors = [];
  const fail = (message) => errors.push(message);

  if (!Array.isArray(documents)) fail("documents.json must be an array.");
  if (!Array.isArray(chunks)) fail("chunks.json must be an array.");
  if (!manifest || typeof manifest !== "object") {
    fail("manifest.json must be an object.");
  }

  if (!Array.isArray(documents) || !Array.isArray(chunks)) {
    return { ok: false, errors };
  }

  const loadedSources = sources ?? loadKnowledgeSources();
  const urls = canonicalUrls ?? createCanonicalUrlSet(loadedSources);
  const documentIds = new Set();
  const serviceByKey = new Map(
    loadedSources.catalog.map((service) => [
      `${service.group}:${service.slug}`,
      service,
    ]),
  );
  const publicIndustrySlugs = new Set(
    loadedSources.industryRegistry.map((industry) => industry.slug),
  );
  const supportedDocumentTypes = new Set(
    loadedSources.knowledgeDocumentTypes,
  );
  const supportedSectionTypes = new Set(
    loadedSources.knowledgeSectionTypes,
  );
  const invalidContentPattern =
    /\[\s*TO\s*FILL\s*\]|TBD|TODO|PLACEHOLDER|\$\d|(?:USD|dollars)\s*\d/i;

  const documentById = new Map();
  for (const document of documents) {
    if (!document || typeof document !== "object") {
      fail("A document entry is not an object.");
      continue;
    }
    if (!document.id) fail("A document is missing its ID.");
    if (document.id && documentIds.has(document.id)) {
      fail(`Duplicate document ID: ${document.id}.`);
    }
    if (document.id) {
      documentIds.add(document.id);
      documentById.set(document.id, document);
    }

    if (!supportedDocumentTypes.has(document.type)) {
      fail(`Document ${document.id ?? "<missing>"} has an unsupported type.`);
    }

    if (!isNonEmptyString(document.title)) {
      fail(`Document ${document.id ?? "<missing>"} has no title.`);
    }
    if (!isNonEmptyString(document.content)) {
      fail(`Document ${document.id ?? "<missing>"} has empty content.`);
    }
    if (!isNonEmptyString(document.sourceUrl)) {
      fail(`Document ${document.id ?? "<missing>"} has no source URL.`);
    } else if (!urls.has(document.sourceUrl)) {
      fail(
        `Document ${document.id ?? "<missing>"} has a non-canonical source URL: ${document.sourceUrl}.`,
      );
    }
    if (!isNonEmptyString(document.sourceFile)) {
      fail(`Document ${document.id ?? "<missing>"} has no source file.`);
    } else if (!fs.existsSync(path.resolve(root, document.sourceFile))) {
      fail(
        `Document ${document.id ?? "<missing>"} references a missing source file: ${document.sourceFile}.`,
      );
    }
    if (!supportedSectionTypes.has(document.sectionType)) {
      fail(`Document ${document.id ?? "<missing>"} has no section type.`);
    }
    if (!isNonEmptyString(document.contentVersion)) {
      fail(`Document ${document.id ?? "<missing>"} has no content version.`);
    }
    if (!Array.isArray(document.relatedUrls)) {
      fail(`Document ${document.id ?? "<missing>"} has invalid related URLs.`);
    } else {
      for (const relatedUrl of document.relatedUrls) {
        if (!urls.has(relatedUrl)) {
          fail(
            `Document ${document.id ?? "<missing>"} has a broken relationship: ${relatedUrl}.`,
          );
        }
      }
    }
    validateSourceFiles(
      document.sourceFiles,
      fail,
      `Document ${document.id ?? "<missing>"}`,
    );
    if (invalidContentPattern.test(document.content ?? "")) {
      fail(
        `Document ${document.id ?? "<missing>"} contains unsupported or placeholder content.`,
      );
    }

    if (document.type === "service") {
      if (
        !isNonEmptyString(document.serviceSlug) ||
        !isNonEmptyString(document.serviceGroup)
      ) {
        fail(
          `Document ${document.id} is missing required service metadata.`,
        );
      }
      const service = serviceByKey.get(
        `${document.serviceGroup}:${document.serviceSlug}`,
      );
      if (!service) {
        fail(
          `Document ${document.id} references invalid service slug: ${document.serviceSlug}.`,
        );
      } else if (
        service.group !== document.serviceGroup ||
        service.url !== document.sourceUrl
      ) {
        fail(
          `Document ${document.id} has mismatched service metadata or URL.`,
        );
      }
    }

    if (document.type === "industry") {
      if (document.sectionType === "industry-overview") {
        if (
          !isNonEmptyString(document.industrySlug) ||
          !isNonEmptyString(document.industryName)
        ) {
          fail(
            `Document ${document.id} is missing required industry metadata.`,
          );
        }
        if (!publicIndustrySlugs.has(document.industrySlug)) {
          fail(
            `Document ${document.id} references an invalid public industry: ${document.industrySlug}.`,
          );
        }
      } else if (document.sectionType === "industry-service") {
        if (
          !isNonEmptyString(document.serviceSlug) ||
          !isNonEmptyString(document.serviceGroup) ||
          !isNonEmptyString(document.industrySlug) ||
          !isNonEmptyString(document.industryName)
        ) {
          fail(
            `Document ${document.id} is missing required industry-service metadata.`,
          );
        }
        const industry = loadedSources.getIndustryProfile(
          document.industrySlug,
        );
        const service = serviceByKey.get(
          `${document.serviceGroup}:${document.serviceSlug}`,
        );
        if (!industry || !service) {
          fail(
            `Document ${document.id} references an invalid industry/service combination.`,
          );
        } else {
          const combinations =
            loadedSources.industryCombinations[document.serviceSlug] ?? [];
          if (!combinations.includes(document.industrySlug)) {
            fail(
              `Document ${document.id} references an unapproved industry/service combination.`,
            );
          }
        }
      }
    }

    if (document.type === "location") {
      fail(`Location documents require explicit approved location content: ${document.id}.`);
    }
  }

  const chunkIds = new Set();
  const chunkGroups = new Map();
  for (const chunk of chunks) {
    if (!chunk || typeof chunk !== "object") {
      fail("A chunk entry is not an object.");
      continue;
    }
    if (!chunk.id) fail("A chunk is missing its ID.");
    if (chunk.id && chunkIds.has(chunk.id)) {
      fail(`Duplicate chunk ID: ${chunk.id}.`);
    }
    if (chunk.id) chunkIds.add(chunk.id);
    const parent = documentById.get(chunk.documentId);
    if (!chunk.documentId || !parent) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has an invalid parent document.`);
    }
    if (!isNonEmptyString(chunk.content)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has empty content.`);
    }
    if (!isNonEmptyString(chunk.sourceUrl)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has no source URL.`);
    } else if (!urls.has(chunk.sourceUrl)) {
      fail(
        `Chunk ${chunk.id ?? "<missing>"} has a non-canonical source URL: ${chunk.sourceUrl}.`,
      );
    }
    if (!isNonEmptyString(chunk.sourceFile)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has no source file.`);
    } else if (!fs.existsSync(path.resolve(root, chunk.sourceFile))) {
      fail(
        `Chunk ${chunk.id ?? "<missing>"} references a missing source file: ${chunk.sourceFile}.`,
      );
    }
    if (!supportedSectionTypes.has(chunk.sectionType)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has no section type.`);
    }
    if (!supportedDocumentTypes.has(chunk.type)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has an unsupported type.`);
    }
    if (!isNonEmptyString(chunk.title)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has no title.`);
    }
    if (!isNonEmptyString(chunk.contentVersion)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has no content version.`);
    }
    if (!Array.isArray(chunk.relatedUrls)) {
      fail(`Chunk ${chunk.id ?? "<missing>"} has invalid related URLs.`);
    } else {
      for (const relatedUrl of chunk.relatedUrls) {
        if (!urls.has(relatedUrl)) {
          fail(
            `Chunk ${chunk.id ?? "<missing>"} has a broken relationship: ${relatedUrl}.`,
          );
        }
      }
    }
    validateSourceFiles(
      chunk.sourceFiles,
      fail,
      `Chunk ${chunk.id ?? "<missing>"}`,
    );

    const expectedFingerprint = createContentFingerprint(chunk.content ?? "");
    if (chunk.contentFingerprint !== expectedFingerprint) {
      fail(
        `Chunk ${chunk.id ?? "<missing>"} has an incorrect content fingerprint.`,
      );
    }
    const fingerprintGroup = chunkGroups.get(expectedFingerprint) ?? [];
    fingerprintGroup.push(chunk);
    chunkGroups.set(expectedFingerprint, fingerprintGroup);

    if (parent) {
      for (const field of [
        "type",
        "sourceUrl",
        "sourceFile",
        "contentVersion",
      ]) {
        if (chunk[field] !== parent[field]) {
          fail(
            `Chunk ${chunk.id ?? "<missing>"} has mismatched ${field} metadata.`,
          );
        }
      }
      if (
        !sameOptionalStringArray(chunk.sourceFiles, parent.sourceFiles)
      ) {
        fail(
          `Chunk ${chunk.id ?? "<missing>"} has mismatched sourceFiles metadata.`,
        );
      }
      if (!sameStringArray(chunk.relatedUrls, parent.relatedUrls)) {
        fail(
          `Chunk ${chunk.id ?? "<missing>"} has mismatched relatedUrls metadata.`,
        );
      }
      for (const field of [
        "serviceSlug",
        "serviceGroup",
        "industrySlug",
        "industryName",
        "stateSlug",
        "stateName",
        "citySlug",
        "cityName",
      ]) {
        if (chunk[field] !== parent[field]) {
          fail(
            `Chunk ${chunk.id ?? "<missing>"} has mismatched ${field} metadata.`,
          );
        }
      }
    }
    if (invalidContentPattern.test(chunk.content ?? "")) {
      fail(
        `Chunk ${chunk.id ?? "<missing>"} contains unsupported or placeholder content.`,
      );
    }
  }

  for (const group of chunkGroups.values()) {
    if (group.length <= 1) continue;
    const documentCounts = new Map();
    for (const chunk of group) {
      documentCounts.set(
        chunk.documentId,
        (documentCounts.get(chunk.documentId) ?? 0) + 1,
      );
    }
    const hasSameDocumentDuplicate = [...documentCounts.values()].some(
      (count) => count > 1,
    );
    if (hasSameDocumentDuplicate) {
      fail(
        `Same-document duplicate chunk content: ${group
          .map((chunk) => chunk.id)
          .join(", ")}.`,
      );
    }

    const expectedScope = hasSameDocumentDuplicate
      ? "same-document"
      : "intentional-cross-document";
    const expectedChunkIds = group
      .map((chunk) => chunk.id)
      .sort(compareChunkIds);
    const expectedDocumentIds = [...documentCounts.keys()].sort();
    for (const chunk of group) {
      if (chunk.duplicateScope !== expectedScope) {
        fail(
          `Chunk ${chunk.id} has incorrect duplicateScope metadata.`,
        );
      }
      if (
        !sameStringArray(chunk.equivalentChunkIds, expectedChunkIds)
      ) {
        fail(
          `Chunk ${chunk.id} has incorrect equivalentChunkIds metadata.`,
        );
      }
      if (
        !sameStringArray(
          chunk.equivalentDocumentIds,
          expectedDocumentIds,
        )
      ) {
        fail(
          `Chunk ${chunk.id} has incorrect equivalentDocumentIds metadata.`,
        );
      }
    }
  }

  for (const chunk of chunks) {
    if (!chunk || typeof chunk !== "object") continue;
    const group = chunkGroups.get(chunk.contentFingerprint);
    if (group?.length === 1) {
      if (
        chunk.duplicateScope !== "unique" ||
        !sameStringArray(chunk.equivalentChunkIds, [chunk.id]) ||
        !sameStringArray(chunk.equivalentDocumentIds, [chunk.documentId])
      ) {
        fail(
          `Chunk ${chunk.id} has incorrect unique duplicate metadata.`,
        );
      }
    }
  }

  if (manifest && typeof manifest === "object") {
    if (manifest.schemaVersion !== "phase-1-v1") {
      fail("Manifest has an unsupported schema version.");
    }
    if (manifest.totalDocuments !== documents.length) {
      fail("Manifest document total does not match documents.json.");
    }
    if (manifest.totalChunks !== chunks.length) {
      fail("Manifest chunk total does not match chunks.json.");
    }
    if (!Array.isArray(manifest.sourceFiles)) {
      fail("Manifest sourceFiles must be an array.");
    } else {
      validateSourceFiles(manifest.sourceFiles, fail, "Manifest");
    }
    const actualDocumentCounts = getActualCounts(documents);
    const actualChunkCounts = getActualCounts(chunks);
    if (
      JSON.stringify(manifest.documentCountsByCategory) !==
      JSON.stringify(actualDocumentCounts)
    ) {
      fail("Manifest document category counts are incorrect.");
    }
    if (
      JSON.stringify(manifest.chunkCountsByCategory) !==
      JSON.stringify(actualChunkCounts)
    ) {
      fail("Manifest chunk category counts are incorrect.");
    }
    if (manifest.contentHash !== hashJson({ documents, chunks })) {
      fail("Manifest content hash does not match generated content.");
    }
    if (
      manifest.contentVersion !==
      `phase-1-v1-${manifest.contentHash.slice(0, 12)}`
    ) {
      fail("Manifest content version does not match its content hash.");
    }
    if (
      JSON.stringify(manifest.expectedCounts) !==
      JSON.stringify({
        company: 3,
        service: 42,
        industry: 119,
        location: 0,
        total: 164,
      })
    ) {
      fail("Manifest has unexpected expected-count values.");
    }
    if (
      actualDocumentCounts.company !== 3 ||
      actualDocumentCounts.service !== 42 ||
      actualDocumentCounts.industry !== 119 ||
      actualDocumentCounts.location !== 0 ||
      documents.length !== 164
    ) {
      fail(
        `Unexpected document counts: ${JSON.stringify(actualDocumentCounts)}.`,
      );
    }
    const duplicateSummary = summarizeDuplicateContent(chunks);
    if (
      JSON.stringify(manifest.duplicateContentSummary) !==
      JSON.stringify(duplicateSummary)
    ) {
      fail("Manifest duplicate-content summary is incorrect.");
    }
  }

  return { ok: errors.length === 0, errors };
}

function assertKnowledgeValid(result) {
  const validation = validateKnowledge(result);
  if (!validation.ok) {
    throw new Error(
      `Knowledge validation failed:\n${validation.errors
        .map((error) => `- ${error}`)
        .join("\n")}`,
    );
  }
  return validation;
}

function writeKnowledge(outputDirectory, result) {
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(outputDirectory, "documents.json"),
    stableJson(result.documents),
  );
  fs.writeFileSync(
    path.join(outputDirectory, "chunks.json"),
    stableJson(result.chunks),
  );
  fs.writeFileSync(
    path.join(outputDirectory, "manifest.json"),
    stableJson(result.manifest),
  );
}

function readKnowledge(outputDirectory) {
  return {
    documents: JSON.parse(
      fs.readFileSync(path.join(outputDirectory, "documents.json"), "utf8"),
    ),
    chunks: JSON.parse(
      fs.readFileSync(path.join(outputDirectory, "chunks.json"), "utf8"),
    ),
    manifest: JSON.parse(
      fs.readFileSync(path.join(outputDirectory, "manifest.json"), "utf8"),
    ),
  };
}

module.exports = {
  addDuplicateMetadata,
  assertKnowledgeValid,
  compareChunkIds,
  createContentFingerprint,
  generateKnowledge,
  hashJson,
  loadChunkingConfig,
  loadKnowledgeSources,
  normalizeChunkContent,
  readKnowledge,
  splitTextByLimit,
  validateKnowledge,
  writeKnowledge,
};
