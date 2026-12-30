import type {
  SemanticCandidate,
  SemanticRetriever,
} from "@/lib/chatbot/retrieval/types";

export const noopSemanticRetriever: SemanticRetriever = {
  async search(): Promise<readonly SemanticCandidate[]> {
    return [];
  },
};
