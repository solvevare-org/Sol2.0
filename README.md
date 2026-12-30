# Solvevare

Solvevare is a Next.js App Router application. Public pages, including the location and service routes, continue to be generated at build time where `generateStaticParams` is defined. The site runs as a standard Next.js Node.js deployment so the contact Route Handler can send email.

## Local development

```bash
npm install
npm run dev
```

Set the server-only environment variables below before testing contact submissions. Run `npm run build` to generate the production application and `npm start` to serve that build locally.

## Contact email setup

The global website chat is the site's public lead-generation flow. It collects the visitor's need, business, and email address or phone number, then submits to `POST /api/contact` when they provide their contact details. The site does not send an automatic acknowledgement.

Configure these variables in the server environment. None should use a `NEXT_PUBLIC_` prefix.

| Variable | Required | Description |
| --- | --- | --- |
| `SMTP_HOST` | Yes | Hostname of the SMTP provider |
| `SMTP_PORT` | Yes | Use `587` for STARTTLS or `465` for implicit TLS |
| `SMTP_SECURE` | Yes | `false` on port `587`; `true` on port `465` |
| `SMTP_USER` | Yes | SMTP authentication username |
| `SMTP_PASS` | Yes | SMTP authentication password |
| `SMTP_FROM` | Yes | Verified sender email address permitted by the SMTP provider |
| `CONTACT_EMAIL` | Yes | Destination for Solvevare's lead notifications |
| `UPSTASH_REDIS_REST_URL` | Yes | HTTPS REST URL for a shared Upstash Redis database |
| `UPSTASH_REDIS_REST_TOKEN` | Yes | REST token for that Upstash Redis database |

For port `587`, the server requires STARTTLS. Port `465` uses an implicit TLS connection. Use a provider-issued SMTP account and a verified sender address; credentials and recipient addresses stay on the server.

The contact endpoint requires the shared Upstash store for atomic rate limiting and duplicate protection. It permits up to five submissions per IP per 15-minute window and prevents reuse of an idempotency key for 15 minutes. It fails closed if SMTP or the shared store is not configured or available.

An HTTP success means the SMTP server accepted the notification for processing. SMTP acceptance does **not** guarantee delivery to the destination inbox.

## Vercel deployment

1. Import the repository into Vercel as a Next.js project. Vercel's standard Next.js build and Node.js server deployment are used; do not configure a static output directory or `output: export`.
2. Create an Upstash Redis database and connect it to the Vercel project (or copy its REST URL and token from Upstash).
3. In **Vercel → Project → Settings → Environment Variables**, add all nine variables from the table above. Select the applicable **Production** and **Preview** environments for each variable. Use a separate SMTP account/destination and a separate Upstash database for Preview where possible, so preview submissions cannot reach the production inbox.
4. Redeploy after adding or changing variables. Verify a submission using the preview deployment and its test SMTP account before promoting a production deployment.

Do not commit `.env` files, SMTP credentials, or Upstash tokens. Configure local values in an ignored `.env.local` file.

## AI generation setup

Phase 3 uses Google's official `@google/genai` SDK with the verified
`gemini-3.1-flash-lite` model. The implementation does not enable web search
or store interactions. The model receives only approved retrieved knowledge
and the bounded conversation context.

Configure these server-only variables:

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Google Gemini API key; never use a `NEXT_PUBLIC_` prefix |
| `GEMINI_MODEL` | No | Defaults to `gemini-3.1-flash-lite` |
| `AI_PROVIDER` | No | Defaults to `gemini` |
| `GEMINI_TIMEOUT_MS` | No | Provider timeout in milliseconds; defaults to `15000` |
| `AI_MAX_OUTPUT_TOKENS` | No | Maximum generated output tokens; defaults to `500` |
| `AI_MAX_CONTEXT_MESSAGES` | No | Maximum retained conversation messages; defaults to `8` |
| `AI_MAX_RETRIEVAL_CHUNKS` | No | Maximum retrieved chunks; defaults to `5` |
| `AI_MONTHLY_BUDGET_USD` | No | Monthly AI usage cap; defaults to `15` |
| `AI_INPUT_USD_PER_MILLION` | No | Input-token price override; defaults to `0.25` |
| `AI_CACHED_INPUT_USD_PER_MILLION` | No | Cached-input price override; defaults to `0.025` |
| `AI_OUTPUT_USD_PER_MILLION` | No | Output-token price override; defaults to `1.5` |

The existing `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
variables are also required for atomic monthly usage accounting. The budget
store reserves an estimate before provider calls based on the bounded prompt
size, configured output-token limit, and an additional allowance for thinking
tokens. Gemini-reported prompt, cached, output, and thinking usage is settled
atomically. Reservations from unknown provider failures remain held for up to
15 minutes and are then reclaimed. Provider usage can exceed the estimate; in
that case actual reported spend is recorded, but the reservation cannot
retroactively prevent that overrun. The estimate is therefore not a
mathematically guaranteed hard cap.

Generated factual chatbot answers must consist of exact excerpts from
retrieved knowledge chunks. Each excerpt is tied to its chunk ID and source
URL, and the response citations must match those chunks. This deterministic
check rejects paraphrases and unsupported statements; non-answer fallbacks
such as clarification do not require citations.

### Isolated local chatbot testing

Live chatbot requests normally use the shared `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN` configuration. To test the chatbot locally without
touching production budget or rate-limit data, create a **separate Upstash
Redis database** and add its server-only REST URL and token to the ignored
root `.env.local`:

| Variable | Description |
| --- | --- |
| `CHATBOT_TEST_REDIS_ENABLED` | Set to `true` only for local `next dev` testing |
| `CHATBOT_TEST_REDIS_REST_URL` | REST URL for the separate test database |
| `CHATBOT_TEST_REDIS_REST_TOKEN` | REST token for the separate test database |

When enabled, both chat rate limiting and AI budget accounting use that test
database and the `chatbot:test:` key namespace. The test URL must differ from
the configured normal Upstash URL. The test switch is accepted only when
`NODE_ENV=development`; production requests reject it. Contact submissions
continue using the normal Redis configuration. Never put test credentials in
`NEXT_PUBLIC_` variables or configure these values in Vercel.

## GoHighLevel activation

The chatbot currently has a disabled-by-default GoHighLevel architecture.
No GHL credential, Location ID, custom field ID, tag name, pipeline ID,
workflow ID, or workflow configuration is assumed.

The future GHL adapter supports:

- Private Integration Token authentication.
- OAuth access-token authentication.
- Bearer authorization and the GHL API Version header.
- Contact search by email or phone.
- Existing contact update.
- New contact creation.
- Duplicate prevention through lookup and idempotency.
- Optional custom-field mapping.
- Optional existing-tag mapping.
- Safe email fallback when GHL is disabled or unavailable.

To activate GHL later, configure these server-only variables:

| Variable | Required when enabled | Description |
| --- | --- | --- |
| `GHL_ENABLED` | Yes | Set to `true` only after account access and configuration are verified |
| `GHL_AUTH_MODE` | Yes | `private-integration` or `oauth` |
| `GHL_API_TOKEN` | Yes | Server-side private integration token or OAuth access token |
| `GHL_LOCATION_ID` | Yes | Actual GHL location/sub-account ID |
| `GHL_API_BASE_URL` | No | Defaults to `https://services.leadconnectorhq.com` |
| `GHL_API_VERSION` | No | Defaults to `2021-07-28` |
| `GHL_CUSTOM_FIELD_BUSINESS_NAME_ID` | Yes when GHL enabled | Actual existing custom field ID |
| `GHL_CUSTOM_FIELD_INTERESTED_SERVICE_ID` | Yes when GHL enabled | Actual existing custom field ID |
| `GHL_CUSTOM_FIELD_REQUIREMENTS_ID` | Yes when GHL enabled | Actual existing custom field ID |
| `GHL_CUSTOM_FIELD_CONVERSATION_SUMMARY_ID` | Yes when GHL enabled | Actual existing custom field ID |
| `GHL_TAG_CHATBOT_LEAD` | Yes when GHL enabled | Actual existing GHL tag name |
| `GHL_TAG_HUMAN_HANDOFF` | Yes when GHL enabled | Actual existing GHL tag name |
| `GHL_TAG_CONSULTATION` | Yes when GHL enabled | Actual existing GHL tag name |

The company currently has no accessible GHL account/sub-account. Therefore:

- No live GHL authentication test has been performed.
- No Location ID is configured.
- No custom field IDs are configured.
- No tag names are configured.
- No workflow IDs are configured.
- No GHL workflow has been created or modified.

Before activation, obtain:

1. A valid private integration token or OAuth access token.
2. The actual GHL Location ID.
3. Actual custom field IDs for business name, interested service,
   requirements, and conversation summary.
4. Actual existing tag names for chatbot lead, human handoff, and consultation.
5. Confirmation of which existing workflows should receive the chatbot lead.
6. Confirmation of workflow trigger fields and any required pipeline/stage IDs.

The GHL API and workflow behavior require external verification after account
access is provided. Do not use placeholder IDs or fake tag names.

## Validation commands

```bash
npm run lint
npm run validate
npm run build
```

`npm run validate` runs linting and the content and service-visual audits. The production build also audits the HTML and sitemaps generated by Next.js and writes `.next/content-audit-report.csv`. To refresh the tracked keyword map from a completed build, run `npm run validate:generated -- --refresh-keyword-map`.
