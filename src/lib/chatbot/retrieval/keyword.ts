import type { KnowledgeChunk } from "@/lib/chatbot/knowledge/schema";

export type KeywordDocument = {
  chunk: KnowledgeChunk;
  titleTerms: string[];
  contentTerms: string[];
  metadataTerms: string[];
};

export type KeywordIndex = {
  documents: KeywordDocument[];
  documentFrequency: Map<string, number>;
  averageLength: number;
};

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "can",
  "do",
  "does",
  "for",
  "how",
  "i",
  "is",
  "it",
  "of",
  "on",
  "the",
  "to",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "with",
  "you",
]);

function stemToken(token: string): string {
  if (token.length > 5 && token.endsWith("ies")) {
    return `${token.slice(0, -3)}y`;
  }
  if (
    token.length > 5 &&
    token.endsWith("ing") &&
    !token.endsWith("thing")
  ) {
    return token.slice(0, -3);
  }
  if (token.length > 4 && token.endsWith("s") && !token.endsWith("ss")) {
    return token.slice(0, -1);
  }
  return token;
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(" ")
    .filter((token) => token && !STOP_WORDS.has(token))
    .map(stemToken);
}

function metadataText(chunk: KnowledgeChunk): string {
  return [
    chunk.serviceSlug,
    chunk.serviceGroup,
    chunk.industrySlug,
    chunk.industryName,
    chunk.sectionType,
  ]
    .filter(Boolean)
    .join(" ");
}

export function buildKeywordIndex(
  chunks: readonly KnowledgeChunk[],
): KeywordIndex {
  const documentFrequency = new Map<string, number>();
  const documents = chunks.map((chunk) => {
    const titleTerms = tokenize(chunk.title);
    const contentTerms = tokenize(chunk.content);
    const metadataTerms = tokenize(metadataText(chunk));
    const uniqueTerms = new Set([
      ...titleTerms,
      ...contentTerms,
      ...metadataTerms,
    ]);
    for (const term of uniqueTerms) {
      documentFrequency.set(
        term,
        (documentFrequency.get(term) ?? 0) + 1,
      );
    }
    return { chunk, titleTerms, contentTerms, metadataTerms };
  });
  const averageLength =
    documents.length === 0
      ? 1
      : documents.reduce(
          (total, document) =>
            total +
            document.titleTerms.length +
            document.contentTerms.length,
          0,
        ) / documents.length;

  return { documents, documentFrequency, averageLength };
}

function termFrequency(terms: readonly string[], term: string): number {
  let count = 0;
  for (const item of terms) {
    if (item === term) count += 1;
  }
  return count;
}

function bm25Term(
  frequency: number,
  documentLength: number,
  averageLength: number,
  inverseDocumentFrequency: number,
): number {
  if (frequency === 0) return 0;
  const k1 = 1.2;
  const b = 0.75;
  const normalization =
    frequency +
    k1 * (1 - b + b * (documentLength / Math.max(averageLength, 1)));
  return inverseDocumentFrequency * ((frequency * (k1 + 1)) / normalization);
}

export function scoreKeywordDocument(
  query: string,
  document: KeywordDocument,
  index: KeywordIndex,
): number {
  const queryTerms = [...new Set(tokenize(query))];
  if (queryTerms.length === 0) return 0;

  const documentLength =
    document.titleTerms.length + document.contentTerms.length;
  let rawScore = 0;
  let matchedTerms = 0;

  for (const term of queryTerms) {
    const frequency = index.documentFrequency.get(term) ?? 0;
    if (frequency === 0) continue;

    const titleFrequency = termFrequency(document.titleTerms, term);
    const contentFrequency = termFrequency(document.contentTerms, term);
    const metadataFrequency = termFrequency(document.metadataTerms, term);
    if (
      titleFrequency === 0 &&
      contentFrequency === 0 &&
      metadataFrequency === 0
    ) {
      continue;
    }

    matchedTerms += 1;
    const inverseDocumentFrequency = Math.log(
      1 +
        (index.documents.length - frequency + 0.5) /
          (frequency + 0.5),
    );
    rawScore +=
      bm25Term(
        titleFrequency,
        documentLength,
        index.averageLength,
        inverseDocumentFrequency,
      ) *
        2.6 +
      bm25Term(
        contentFrequency,
        documentLength,
        index.averageLength,
        inverseDocumentFrequency,
      ) +
      metadataFrequency * inverseDocumentFrequency * 1.25;
  }

  if (matchedTerms === 0) return 0;

  const normalizedQuery = normalizeText(query);
  const normalizedTitle = normalizeText(document.chunk.title);
  const normalizedContent = normalizeText(document.chunk.content);
  const phraseBoost =
    normalizedQuery.length >= 8 &&
    (normalizedTitle.includes(normalizedQuery) ||
      normalizedContent.includes(normalizedQuery))
      ? 0.55
      : 0;
  const coverage = matchedTerms / queryTerms.length;
  const weighted = rawScore * coverage + phraseBoost;
  return 1 - Math.exp(-weighted / 3.2);
}
