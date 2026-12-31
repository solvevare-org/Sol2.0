# Chatbot fix verification

This report supersedes the failures recorded in CHATBOT_NATURAL_AUDIT.md for the tested journeys. Changes are local; no commit, push or deployment was performed for this work.

## Fixes

| Previously reproduced issue | Change | Verification |
| --- | --- | --- |
| Combined hello / thanks phrases fail | Expanded social intents and useful open discovery prompts | Actual local API retest and regression tests |
| Arbitrary service context on generic help | Social discovery bypasses retrieval; ambiguous retrieval preserves only existing valid context | API help journey |
| Services overview misroutes to offer/pricing | Explicit company overview retrieval filter | Real corpus regression and API retest |
| HVAC missed calls / appointments clarification loop | Explicit service + industry retrieval routing | Same three-turn discovery journey rerun |
| Pricing follow-up loses service | Retains service context and asks for quote scope without inventing a price | API retest |
| Short general follow-up loses topic | Routes a contextual simplification through bounded general Gemini guidance | Actual Gemini retest and regression |
| Setup follow-up returned invalid_response | Retrieves a narrowly scoped overview from active/recent service topic; source excerpt still passes full grounding validation | API retest |
| Roman Urdu enquiry/follow-up fails | Localized discovery and retained website context for tested phrases | Three-turn API journey and regression |
| Mobile-app/SEO answer irrelevance | Service overview filters and compact verified source excerpts | API topic switch and real corpus test |
| Injection attempt poisons later safe messages | Reject current injection; exclude previously rejected injection text from model history | Same injection -> company question journey and regression |
| Typed human handoff ignored | Shared human intent detector starts UI lead flow | Visible Chrome Enter submission |
| Question stored as name | Answer interruption, preserve current lead stage, offer resume/cancel | Visible Chrome test |
| Cancel stored as business | Explicit cancel clears lead fields/submission key and returns to chat | Visible Chrome test |
| Repeated lead gets duplicate rejection | Fresh human/service workflow resets submission key; retries within a workflow retain the same key | Two completed real leads in the same browser session without reload |
| Indefinite pending client request | Bounded chat/contact fetch deadlines, guarded submission and clearer connection failure message | Source review and TypeScript checks; no induced network outage in browser |
| Confirmation failure hidden behind team success | Contact API returns accepted/failed/not_applicable acknowledgement status; UI reports the appropriate outcome | Real browser email and phone leads; mocked failure/temporary rejection regressions |
| Temporary acknowledgement rejection | One retry for an explicit SMTP 4xx rejection; uncertain delivery is not automatically retried | Mocked SMTP test verifies team notification is not duplicated |
| General guidance looks like sourced company answer | Explicit API metadata and UI label for general guidance | API retest metadata; UI implementation checks |
| Corpus headings / SEO metadata appear in chat | Compact source excerpt stops before metadata and validates original evidence | API retest and real corpus regression |

## Security and factual boundaries

Company answers still use validateGroundedResponse, retrieved chunk IDs, exact source URLs, supported source excerpts and pricing rejection. Narrow routing does not accept generated unsourced company claims. General Gemini guidance is bounded and source-free, labeled separately, and restricted to business technology topics. Existing rate limits, monthly provider budget accounting and origin/body validation remain active.

## Actual local retest

Raw evidence: chatbot-natural-retest-results.json. Seven natural journeys, 20 API turns. All requests returned HTTP 200; none returned invalid_response/provider_error/timeout. Geography remained unsupported, injection remained rejected, and safe company questions recovered after that rejection. Roman Urdu discovery and price scoping intentionally ask targeted clarification questions.

Browser evidence observed:

- Typed human-contact request opened name collection.
- Asking services during name collection returned sourced information and stayed at name collection.
- Cancel returned to normal chat, with empty input.
- QA Final Email lead: team notification and customer acknowledgement accepted by SMTP; UI displayed the acknowledgement status.
- QA Final Phone lead: fictional +12025550123 submitted immediately afterward in the same session; team notification accepted, no duplicate-key error. No call/SMS was made.

## Remaining deployment limitations

- SMTP acceptance is not independent proof of inbox placement. Spam filtering/bounces are external to this local test.
- GHL_ENABLED is false locally. Actual CRM contact creation is not verified; phone leads currently produce team email notifications.
- Acknowledgements have bounded retry/status reporting, not a durable background delivery queue. Permanent SMTP rejection is surfaced without inviting duplicate lead submission.
- Roman Urdu handling is tested for the documented discovery journey, not unrestricted translation of all company knowledge. Company source excerpts remain in their approved language.
- No finite natural test establishes absence of all future bugs or universal prompt-injection resistance.
- Production environment variables and a deployed Vercel smoke test are required before live sign-off.

## Automated checks

Application/test files changed across the current local chatbot work:

- src/lib/chatbot/ai/conversation.ts (new intent/routing/general guidance helpers)
- src/lib/chatbot/ai/generation.ts (routing, safe history, verified excerpts, source-aligned context)
- src/lib/chatbot/ai/types.ts and src/lib/chatbot/api/handler.ts (general-guidance metadata)
- src/components/ChatBar.tsx (lead controls, deadlines, submission guard, delivery messages and label)
- src/lib/chatbot/ui/chat-flow.ts (contact deadline and acknowledgement result)
- src/lib/email/mailer.ts (customer acknowledgement, bounded temporary-rejection retry and status)
- src/app/api/contact/route.ts (acknowledgement status in response)
- scripts/chatbot-ai/test.js and scripts/chatbot-api/test.js (regressions)

- `npm run validate`: PASS, exit 0. Knowledge 32/32; retrieval 18/18; AI 65/65; API/email 22/22; GHL mocked integration 14/14. Total 151 tests, zero failures.
- `npx tsc --noEmit`: PASS.
- Lint: zero errors; four pre-existing next/image warnings on service/group pages.
- `npm run build`: PASS, exit 0. Compilation and TypeScript succeeded; 691/691 static pages generated; generated-content audit passed for 680 content pages.
- Local compiled production server on port 3002: startup PASS. Four real API smoke checks returned HTTP 200: combined greeting, sourced service overview, rejection of API-key injection and actual Gemini general guidance. Production-mode test Redis was disabled for this one process; no environment files were edited.
- Browser lead tests: same-session email and phone notifications accepted; email acknowledgement accepted. Input cleared, no duplicate-key rejection.

Local code/build verification is green for the audited defects. Live production approval remains conditional on deploying this exact code with the intended Vercel environment and verifying that deployment. No environment files, credentials or production settings were edited in this work.
