import { generateAIResponseFromCorpus } from "@/lib/chatbot/ai/runtime";
import { handleChatRequest } from "@/lib/chatbot/api/handler";
import { reserveChatRequest } from "@/lib/email/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleChatRequest(request, {
    generate: generateAIResponseFromCorpus,
    reserveChatRequest,
  });
}
