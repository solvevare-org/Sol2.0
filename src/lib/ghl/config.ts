import "server-only";

import type { GHLAuthMode } from "@/lib/ghl/types";

export type GHLConfig = {
  enabled: boolean;
  authMode: GHLAuthMode;
  apiToken: string;
  locationId: string;
  baseUrl: string;
  apiVersion: string;
  customFieldIds: {
    businessName?: string;
    interestedService?: string;
    requirements?: string;
    conversationSummary?: string;
  };
  tags: {
    chatbotLead?: string;
    humanHandoff?: string;
    consultation?: string;
  };
};

function optional(environment: NodeJS.ProcessEnv, name: string) {
  return environment[name]?.trim() || undefined;
}

export function getGHLConfig(
  environment: NodeJS.ProcessEnv = process.env,
): GHLConfig {
  const enabled = environment.GHL_ENABLED?.trim().toLowerCase() === "true";
  const authMode =
    environment.GHL_AUTH_MODE?.trim() ||
    "private-integration";
  if (
    authMode !== "private-integration" &&
    authMode !== "oauth"
  ) {
    throw new Error(
      "GHL_AUTH_MODE must be private-integration or oauth.",
    );
  }

  return {
    enabled,
    authMode,
    apiToken: environment.GHL_API_TOKEN?.trim() ?? "",
    locationId: environment.GHL_LOCATION_ID?.trim() ?? "",
    baseUrl:
      environment.GHL_API_BASE_URL?.trim() ||
      "https://services.leadconnectorhq.com",
    apiVersion:
      environment.GHL_API_VERSION?.trim() || "2021-07-28",
    customFieldIds: {
      businessName: optional(
        environment,
        "GHL_CUSTOM_FIELD_BUSINESS_NAME_ID",
      ),
      interestedService: optional(
        environment,
        "GHL_CUSTOM_FIELD_INTERESTED_SERVICE_ID",
      ),
      requirements: optional(
        environment,
        "GHL_CUSTOM_FIELD_REQUIREMENTS_ID",
      ),
      conversationSummary: optional(
        environment,
        "GHL_CUSTOM_FIELD_CONVERSATION_SUMMARY_ID",
      ),
    },
    tags: {
      chatbotLead: optional(
        environment,
        "GHL_TAG_CHATBOT_LEAD",
      ),
      humanHandoff: optional(
        environment,
        "GHL_TAG_HUMAN_HANDOFF",
      ),
      consultation: optional(
        environment,
        "GHL_TAG_CONSULTATION",
      ),
    },
  };
}

export function assertGHLConfig(config: GHLConfig): void {
  if (!config.apiToken) {
    throw new Error("GHL_API_TOKEN is required when GHL is enabled.");
  }
  if (!config.locationId) {
    throw new Error("GHL_LOCATION_ID is required when GHL is enabled.");
  }
  const requiredFields = [
    ["GHL_CUSTOM_FIELD_BUSINESS_NAME_ID", config.customFieldIds.businessName],
    ["GHL_CUSTOM_FIELD_INTERESTED_SERVICE_ID", config.customFieldIds.interestedService],
    ["GHL_CUSTOM_FIELD_REQUIREMENTS_ID", config.customFieldIds.requirements],
    ["GHL_CUSTOM_FIELD_CONVERSATION_SUMMARY_ID", config.customFieldIds.conversationSummary],
    ["GHL_TAG_CHATBOT_LEAD", config.tags.chatbotLead],
    ["GHL_TAG_HUMAN_HANDOFF", config.tags.humanHandoff],
    ["GHL_TAG_CONSULTATION", config.tags.consultation],
  ] as const;
  for (const [name, value] of requiredFields) {
    if (!value) {
      throw new Error(`${name} is required when GHL is enabled.`);
    }
  }
}
