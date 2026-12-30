export const KNOWLEDGE_DOCUMENT_TYPES = [
  "company",
  "service",
  "industry",
  "location",
] as const;

export const KNOWLEDGE_SECTION_TYPES = [
  "overview",
  "problem",
  "feature",
  "implementation-step",
  "faq",
  "industry-overview",
  "industry-service",
  "company-overview",
  "company-identity",
  "company-contact",
  "location-context",
] as const;

export type KnowledgeDocumentType = (typeof KNOWLEDGE_DOCUMENT_TYPES)[number];
export type KnowledgeSectionType = (typeof KNOWLEDGE_SECTION_TYPES)[number];

export type KnowledgeMetadata = {
  serviceSlug?: string;
  serviceGroup?: string;
  industrySlug?: string;
  industryName?: string;
  stateSlug?: string;
  stateName?: string;
  citySlug?: string;
  cityName?: string;
};

export type KnowledgeDocument = KnowledgeMetadata & {
  id: string;
  type: KnowledgeDocumentType;
  title: string;
  content: string;
  sourceUrl: string;
  sourceFile: string;
  sourceFiles?: string[];
  sectionType: KnowledgeSectionType;
  relatedUrls: string[];
  contentVersion: string;
};

export type KnowledgeDuplicateScope =
  | "unique"
  | "intentional-cross-document"
  | "same-document";

export type KnowledgeChunk = KnowledgeMetadata & {
  id: string;
  documentId: string;
  type: KnowledgeDocumentType;
  title: string;
  content: string;
  sourceUrl: string;
  sourceFile: string;
  sourceFiles?: string[];
  sectionType: KnowledgeSectionType;
  relatedUrls: string[];
  contentVersion: string;
  contentFingerprint: string;
  duplicateScope: KnowledgeDuplicateScope;
  equivalentChunkIds: string[];
  equivalentDocumentIds: string[];
};

export type KnowledgeChunkingConfig = {
  maxCharacters: number;
  minCharacters: number;
  overlapCharacters: number;
};

export const DEFAULT_KNOWLEDGE_CHUNKING_CONFIG: KnowledgeChunkingConfig = {
  maxCharacters: 1800,
  minCharacters: 80,
  overlapCharacters: 0,
};

export type KnowledgeManifest = {
  schemaVersion: "phase-1-v1";
  generationTimestamp: string;
  contentVersion: string;
  contentHash: string;
  sourceFiles: string[];
  totalDocuments: number;
  totalChunks: number;
  documentCountsByCategory: Record<KnowledgeDocumentType, number>;
  chunkCountsByCategory: Record<KnowledgeDocumentType, number>;
  expectedCounts: {
    company: number;
    service: number;
    industry: number;
    location: number;
    total: number;
  };
  chunkingConfig: KnowledgeChunkingConfig;
  duplicateContentSummary: {
    fingerprintGroups: number;
    intentionalCrossDocumentGroups: number;
    sameDocumentDuplicateGroups: number;
  };
};
