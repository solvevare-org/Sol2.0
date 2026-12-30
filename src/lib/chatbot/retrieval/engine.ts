import type { KnowledgeChunk } from "@/lib/chatbot/knowledge/schema";
import {
  buildKeywordIndex,
  normalizeText,
  scoreKeywordDocument,
  tokenize,
} from "@/lib/chatbot/retrieval/keyword";
import { noopSemanticRetriever } from "@/lib/chatbot/retrieval/semantic";
import type {
  RetrievalContext,
  RetrievalOptions,
  RetrievalResult,
  RetrievalResponse,
  SemanticRetriever,
} from "@/lib/chatbot/retrieval/types";

type RankedCandidate = {
  chunk: KnowledgeChunk;
  keywordScore: number;
  semanticScore: number;
  score: number;
};

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20;
const DEFAULT_MIN_SCORE = 0.18;
const DEFAULT_AMBIGUOUS_MARGIN = 0.06;
const GENERIC_SERVICE_QUERY_TERMS = new Set([
  "business",
  "company",
  "help",
  "include",
  "included",
  "includes",
  "service",
  "solvevare",
]);

function matchesFilters(
  chunk: KnowledgeChunk,
  options: RetrievalOptions,
): boolean {
  const filters = options.filters;
  if (!filters) return true;
  if (
    filters.serviceSlug &&
    chunk.serviceSlug !== filters.serviceSlug
  ) {
    return false;
  }
  if (
    filters.serviceGroup &&
    chunk.serviceGroup !== filters.serviceGroup
  ) {
    return false;
  }
  if (
    filters.industrySlug &&
    chunk.industrySlug !== filters.industrySlug
  ) {
    return false;
  }
  if (
    filters.documentType &&
    chunk.type !== filters.documentType
  ) {
    return false;
  }
  if (
    filters.sectionType &&
    chunk.sectionType !== filters.sectionType
  ) {
    return false;
  }
  return true;
}

function contextBoost(
  chunk: KnowledgeChunk,
  context?: RetrievalContext,
): number {
  if (!context) return 0;
  let boost = 0;
  if (
    context.serviceSlug &&
    chunk.serviceSlug === context.serviceSlug
  ) {
    boost += 0.24;
  }
  if (
    context.industrySlug &&
    chunk.industrySlug === context.industrySlug
  ) {
    boost += 0.22;
  }
  if (
    context.documentType &&
    chunk.type === context.documentType
  ) {
    boost += 0.08;
  }
  if (
    context.sectionType &&
    chunk.sectionType === context.sectionType
  ) {
    boost += 0.08;
  }
  return boost;
}

function isCompanyOverviewIntent(query: string): boolean {
  const normalizedQuery = normalizeText(query);
  const refersToCompany =
    /\b(?:solvevare|your company|the company)\b/.test(normalizedQuery);
  const asksForContact =
    /\b(?:address|contact|email|location|phone|telephone|number)\b/.test(
      normalizedQuery,
    );
  const asksAboutCompany =
    /\b(?:what is|who is|tell me about|describe|what does|what services? does)\b/.test(
      normalizedQuery,
    );
  return refersToCompany && asksAboutCompany && !asksForContact;
}

function isApplicationDevelopmentIntent(query: string): boolean {
  const normalizedQuery = normalizeText(query);
  return (
    /\b(?:application|applications|app|apps|software)\b/.test(
      normalizedQuery,
    ) &&
    /\b(?:development|develop|building|build|services?|offer|create)\b/.test(
      normalizedQuery,
    )
  );
}

function intentBoost(
  chunk: KnowledgeChunk,
  query: string,
): number {
  const queryTerms = new Set(tokenize(query));
  const companyOverviewIntent = isCompanyOverviewIntent(query);
  const applicationDevelopmentIntent =
    isApplicationDevelopmentIntent(query);
  const serviceTerms = tokenize(chunk.serviceSlug ?? "");
  const matchedServiceTerms = serviceTerms.filter((term) =>
    queryTerms.has(term),
  );
  const serviceMatch =
    serviceTerms.length > 0 &&
    (serviceTerms.length <= 2
      ? matchedServiceTerms.length >= 1
      : matchedServiceTerms.length >= 2);
  const industryMatch =
    Boolean(chunk.industrySlug) &&
    queryTerms.has(normalizeText(chunk.industrySlug ?? ""));

  const industryOverview =
    chunk.documentId.startsWith("industry:") &&
    !chunk.documentId.startsWith("industry-service:");
  const industryService =
    chunk.documentId.startsWith("industry-service:");

  if (
    companyOverviewIntent &&
    chunk.type === "company" &&
    chunk.sectionType === "company-overview"
  ) {
    return 0.5;
  }
  if (
    companyOverviewIntent &&
    chunk.type === "company" &&
    chunk.sectionType === "company-identity"
  ) {
    return 0.24;
  }
  if (applicationDevelopmentIntent && chunk.type === "service") {
    return chunk.serviceSlug === "custom-software" ? 0.4 : -0.25;
  }
  if (chunk.type === "service" && serviceMatch) return 0.18;
  if (
    industryOverview &&
    industryMatch &&
    !serviceMatch
  ) {
    return 0.18;
  }
  if (
    industryService &&
    serviceMatch &&
    industryMatch
  ) {
    return 0.3;
  }
  if (
    industryService &&
    serviceMatch
  ) {
    return 0.08;
  }
  return 0;
}

function confidenceFromScore(
  score: number,
): "high" | "medium" | "low" {
  if (score >= 0.62) return "high";
  if (score >= 0.35) return "medium";
  return "low";
}

function compareCandidates(left: RankedCandidate, right: RankedCandidate) {
  if (left.score !== right.score) return right.score - left.score;
  if (left.chunk.sourceUrl !== right.chunk.sourceUrl) {
    return left.chunk.sourceUrl.localeCompare(right.chunk.sourceUrl);
  }
  return left.chunk.id.localeCompare(right.chunk.id);
}

function sameServiceTopic(
  left: RankedCandidate,
  right: RankedCandidate,
  query: string,
): boolean {
  if (
    isCompanyOverviewIntent(query) &&
    left.chunk.type === "company" &&
    right.chunk.type === "company"
  ) {
    return true;
  }

  const serviceSlug = left.chunk.serviceSlug;
  const queryTerms = new Set(tokenize(query));
  const meaningfulTerms = [...queryTerms].filter(
    (term) =>
      term.length >= 5 &&
      !GENERIC_SERVICE_QUERY_TERMS.has(term),
  );
  const sameServiceDocuments =
    left.chunk.type === "service" &&
    right.chunk.type === "service";
  const sameIndustryServiceDocuments =
    left.chunk.type === "industry" &&
    right.chunk.type === "industry" &&
    left.chunk.industrySlug === right.chunk.industrySlug;
  return Boolean(
    (sameServiceDocuments || sameIndustryServiceDocuments) &&
      left.chunk.serviceGroup &&
      left.chunk.serviceGroup === right.chunk.serviceGroup &&
      serviceSlug &&
      serviceSlug === right.chunk.serviceSlug &&
      ((meaningfulTerms.length >= 2 &&
        tokenize(serviceSlug).every((term) => queryTerms.has(term))) ||
        (isApplicationDevelopmentIntent(query) &&
          left.chunk.serviceGroup === "software")),
  );
}

function equivalentSources(
  chunk: KnowledgeChunk,
  chunks: readonly KnowledgeChunk[],
) {
  return chunks
    .filter(
      (candidate) =>
        candidate.contentFingerprint === chunk.contentFingerprint,
    )
    .sort((left, right) => left.sourceUrl.localeCompare(right.sourceUrl))
    .map((candidate) => ({
      chunkId: candidate.id,
      documentId: candidate.documentId,
      sourceUrl: candidate.sourceUrl,
      title: candidate.title,
      sectionType: candidate.sectionType,
      ...(candidate.serviceSlug
        ? { serviceSlug: candidate.serviceSlug }
        : {}),
      ...(candidate.serviceGroup
        ? { serviceGroup: candidate.serviceGroup }
        : {}),
      ...(candidate.industrySlug
        ? { industrySlug: candidate.industrySlug }
        : {}),
      ...(candidate.industryName
        ? { industryName: candidate.industryName }
        : {}),
    }));
}

function toResult(
  candidate: RankedCandidate,
  chunks: readonly KnowledgeChunk[],
): RetrievalResult {
  const { chunk } = candidate;
  return {
    chunkId: chunk.id,
    documentId: chunk.documentId,
    sourceUrl: chunk.sourceUrl,
    title: chunk.title,
    content: chunk.content,
    type: chunk.type,
    sectionType: chunk.sectionType,
    ...(chunk.serviceSlug ? { serviceSlug: chunk.serviceSlug } : {}),
    ...(chunk.serviceGroup ? { serviceGroup: chunk.serviceGroup } : {}),
    ...(chunk.industrySlug ? { industrySlug: chunk.industrySlug } : {}),
    ...(chunk.industryName ? { industryName: chunk.industryName } : {}),
    relatedUrls: chunk.relatedUrls,
    contentFingerprint: chunk.contentFingerprint,
    duplicateScope: chunk.duplicateScope,
    equivalentSources: equivalentSources(chunk, chunks),
    score: candidate.score,
    keywordScore: candidate.keywordScore,
    semanticScore: candidate.semanticScore,
    confidence: confidenceFromScore(candidate.score),
  };
}

function selectedContext(result?: RetrievalResult): RetrievalContext {
  if (!result) return {};
  return {
    ...(result.serviceSlug ? { serviceSlug: result.serviceSlug } : {}),
    ...(result.serviceGroup ? { serviceGroup: result.serviceGroup } : {}),
    ...(result.industrySlug ? { industrySlug: result.industrySlug } : {}),
    documentType: result.type,
    sectionType: result.sectionType,
  };
}

function validateOptions(options: RetrievalOptions): void {
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1)
  ) {
    throw new Error("Retrieval limit must be a positive integer.");
  }
  if (
    options.limit !== undefined &&
    options.limit > MAX_LIMIT
  ) {
    throw new Error(`Retrieval limit cannot exceed ${MAX_LIMIT}.`);
  }
  if (
    options.minScore !== undefined &&
    (options.minScore < 0 || options.minScore > 1)
  ) {
    throw new Error("Retrieval minimum score must be between 0 and 1.");
  }
  if (
    options.ambiguousMargin !== undefined &&
    (options.ambiguousMargin < 0 || options.ambiguousMargin > 1)
  ) {
    throw new Error("Ambiguous margin must be between 0 and 1.");
  }
}

async function mergeSemanticCandidates(
  query: string,
  candidates: readonly KnowledgeChunk[],
  options: RetrievalOptions,
  semanticRetriever: SemanticRetriever,
) {
  const semanticCandidates = await semanticRetriever.search(
    query,
    candidates,
    options,
  );
  const scores = new Map<string, number>();
  for (const candidate of semanticCandidates) {
    if (
      !Number.isFinite(candidate.score) ||
      candidate.score < 0 ||
      candidate.score > 1
    ) {
      throw new Error("Semantic retriever returned an invalid score.");
    }
    scores.set(candidate.chunkId, candidate.score);
  }
  return scores;
}

export async function retrieveKnowledge(
  chunks: readonly KnowledgeChunk[],
  query: string,
  options: RetrievalOptions = {},
  semanticRetriever: SemanticRetriever = noopSemanticRetriever,
): Promise<RetrievalResponse> {
  validateOptions(options);
  const normalizedQuery = query.trim();
  const queryTerms = tokenize(normalizedQuery);
  const limit = Math.min(options.limit ?? DEFAULT_LIMIT, MAX_LIMIT);
  const minScore = options.minScore ?? DEFAULT_MIN_SCORE;
  const ambiguousMargin =
    options.ambiguousMargin ?? DEFAULT_AMBIGUOUS_MARGIN;

  if (!normalizedQuery || queryTerms.length === 0) {
    return {
      query,
      status: "unsupported",
      confidence: "none",
      results: [],
      selectedContext: {},
      candidateCount: 0,
    };
  }

  const filteredChunks = chunks.filter((chunk) =>
    matchesFilters(chunk, options),
  );
  const intentFilteredChunks = isCompanyOverviewIntent(normalizedQuery)
    ? filteredChunks.filter((chunk) => chunk.type === "company")
    : filteredChunks;
  const index = buildKeywordIndex(intentFilteredChunks);
  const keywordCandidates = index.documents
    .map((document) => ({
      chunk: document.chunk,
      keywordScore: scoreKeywordDocument(normalizedQuery, document, index),
      semanticScore: 0,
      score: 0,
    }))
    .filter((candidate) => candidate.keywordScore > 0);

  const semanticScores = await mergeSemanticCandidates(
    normalizedQuery,
    intentFilteredChunks,
    options,
    semanticRetriever,
  );
  const rankedCandidates = keywordCandidates
    .map((candidate) => {
      const semanticScore =
        semanticScores.get(candidate.chunk.id) ?? 0;
      const contextScore = contextBoost(
        candidate.chunk,
        options.context,
      );
      const intentScore = intentBoost(
        candidate.chunk,
        normalizedQuery,
      );
      const combined =
        candidate.keywordScore * 0.7 +
        semanticScore * 0.3 +
        contextScore +
        intentScore;
      return {
        ...candidate,
        semanticScore,
        score: Math.min(1, combined),
      };
    })
    .sort(compareCandidates);

  const deduplicated = new Map<string, RankedCandidate>();
  for (const candidate of rankedCandidates) {
    if (
      !deduplicated.has(candidate.chunk.contentFingerprint)
    ) {
      deduplicated.set(
        candidate.chunk.contentFingerprint,
        candidate,
      );
    }
  }
  const candidates = [...deduplicated.values()].sort(compareCandidates);
  const top = candidates[0];

  if (!top || top.score < minScore) {
    return {
      query,
      status: "unsupported",
      confidence: "none",
      results: [],
      selectedContext: {},
      candidateCount: candidates.length,
    };
  }

  const second = candidates[1];
  const ambiguous =
    second !== undefined &&
    top.score - second.score < ambiguousMargin &&
    !sameServiceTopic(top, second, normalizedQuery);
  const status = ambiguous ? "ambiguous" : "matched";
  const results = candidates
    .slice(0, limit)
    .map((candidate) => toResult(candidate, chunks));

  return {
    query,
    status,
    confidence: confidenceFromScore(top.score),
    results,
    selectedContext: selectedContext(results[0]),
    candidateCount: candidates.length,
  };
}
