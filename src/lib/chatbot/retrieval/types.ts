import type {
  KnowledgeChunk,
  KnowledgeDocumentType,
  KnowledgeSectionType,
} from "@/lib/chatbot/knowledge/schema";

export type RetrievalFilters = {
  serviceSlug?: string;
  serviceGroup?: string;
  industrySlug?: string;
  documentType?: KnowledgeDocumentType;
  sectionType?: KnowledgeSectionType;
};

export type RetrievalContext = {
  serviceSlug?: string;
  serviceGroup?: string;
  industrySlug?: string;
  documentType?: KnowledgeDocumentType;
  sectionType?: KnowledgeSectionType;
};

export type RetrievalOptions = {
  filters?: RetrievalFilters;
  context?: RetrievalContext;
  limit?: number;
  minScore?: number;
  ambiguousMargin?: number;
};

export type SemanticCandidate = {
  chunkId: string;
  score: number;
};

export type SemanticRetriever = {
  search(
    query: string,
    chunks: readonly KnowledgeChunk[],
    options: RetrievalOptions,
  ): Promise<readonly SemanticCandidate[]>;
};

export type EquivalentSource = {
  chunkId: string;
  documentId: string;
  sourceUrl: string;
  title: string;
  sectionType: KnowledgeSectionType;
  serviceSlug?: string;
  serviceGroup?: string;
  industrySlug?: string;
  industryName?: string;
};

export type RetrievalResult = {
  chunkId: string;
  documentId: string;
  sourceUrl: string;
  title: string;
  content: string;
  type: KnowledgeDocumentType;
  sectionType: KnowledgeSectionType;
  serviceSlug?: string;
  serviceGroup?: string;
  industrySlug?: string;
  industryName?: string;
  relatedUrls: string[];
  contentFingerprint: string;
  duplicateScope: KnowledgeChunk["duplicateScope"];
  equivalentSources: EquivalentSource[];
  score: number;
  keywordScore: number;
  semanticScore: number;
  confidence: "high" | "medium" | "low";
};

export type RetrievalResponse = {
  query: string;
  status: "matched" | "ambiguous" | "unsupported";
  confidence: "high" | "medium" | "low" | "none";
  results: RetrievalResult[];
  selectedContext: RetrievalContext;
  candidateCount: number;
};
