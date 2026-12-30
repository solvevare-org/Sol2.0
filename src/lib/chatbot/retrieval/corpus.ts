import "server-only";

import chunksJson from "../../../../generated/knowledge/chunks.json";
import manifestJson from "../../../../generated/knowledge/manifest.json";
import type {
  KnowledgeChunk,
  KnowledgeManifest,
} from "@/lib/chatbot/knowledge/schema";
import { retrieveKnowledge } from "@/lib/chatbot/retrieval/engine";
import type {
  RetrievalOptions,
  RetrievalResponse,
} from "@/lib/chatbot/retrieval/types";

export const KNOWLEDGE_CHUNKS = chunksJson as KnowledgeChunk[];
export const KNOWLEDGE_MANIFEST =
  manifestJson as KnowledgeManifest;

export async function retrieveKnowledgeFromCorpus(
  query: string,
  options: RetrievalOptions = {},
): Promise<RetrievalResponse> {
  return retrieveKnowledge(KNOWLEDGE_CHUNKS, query, options);
}
