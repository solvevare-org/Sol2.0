import "server-only";

export type ChatbotRedisConfiguration = {
  url: string;
  token: string;
  keyPrefix: string;
};

const TEST_KEY_PREFIX = "chatbot:test:";

function readRedisConfiguration(
  environment: NodeJS.ProcessEnv,
  urlName: string,
  tokenName: string,
): Omit<ChatbotRedisConfiguration, "keyPrefix"> {
  const rawUrl = environment[urlName]?.trim();
  const token = environment[tokenName]?.trim();
  if (!rawUrl || !token) {
    throw new Error(`${urlName} and ${tokenName} are required.`);
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(`${urlName} is invalid.`);
  }
  if (
    url.protocol !== "https:" &&
    !(environment.NODE_ENV !== "production" && url.protocol === "http:")
  ) {
    throw new Error(`${urlName} must use HTTPS.`);
  }
  if (url.username || url.password) {
    throw new Error(`${urlName} cannot contain credentials.`);
  }
  return { url: url.toString(), token };
}

export function getChatbotRedisConfiguration(
  environment: NodeJS.ProcessEnv = process.env,
): ChatbotRedisConfiguration {
  const enabled = environment.CHATBOT_TEST_REDIS_ENABLED
    ?.trim()
    .toLowerCase();
  if (enabled && enabled !== "true" && enabled !== "false") {
    throw new Error("CHATBOT_TEST_REDIS_ENABLED must be true or false.");
  }

  if (enabled !== "true") {
    return {
      ...readRedisConfiguration(
        environment,
        "UPSTASH_REDIS_REST_URL",
        "UPSTASH_REDIS_REST_TOKEN",
      ),
      keyPrefix: "",
    };
  }

  if (environment.NODE_ENV !== "development") {
    throw new Error(
      "CHATBOT_TEST_REDIS_ENABLED is allowed only in local development.",
    );
  }

  const testConfiguration = readRedisConfiguration(
    environment,
    "CHATBOT_TEST_REDIS_REST_URL",
    "CHATBOT_TEST_REDIS_REST_TOKEN",
  );
  const productionUrl = environment.UPSTASH_REDIS_REST_URL?.trim();
  if (productionUrl) {
    let productionOrigin: string | undefined;
    try {
      productionOrigin = new URL(productionUrl).origin;
    } catch {
      productionOrigin = undefined;
    }
    if (productionOrigin === new URL(testConfiguration.url).origin) {
      throw new Error(
        "Chatbot test Redis must use a separate Redis database.",
      );
    }
  }

  return {
    ...testConfiguration,
    keyPrefix: TEST_KEY_PREFIX,
  };
}
