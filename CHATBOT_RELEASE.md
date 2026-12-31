# Chatbot conversation and lead-flow release

## Changes

- Natural greeting variants, casual service discovery, conversation-history questions, uncertainty and closure now have appropriate routes.
- Generic discovery and simplification use scoped Gemini guidance instead of unrelated industry excerpts. General guidance is labeled in the UI; company facts still pass strict chunk/source/evidence validation.
- Company-overview variants use verified overview excerpts. Revenue guarantees use the approved sales-plan FAQ. Roman Urdu booking receives general guidance in the visitor's language.
- Follow-ups preserve the relevant service; mobile-app/SEO topic switching uses scoped overviews. Rejected injection messages no longer block later safe questions.
- Typed human handoff, cancellation and questions during lead collection are handled without storing questions as names or cancel as business data. Each new lead starts a fresh idempotency key; same-submission retries keep their key.
- Team notifications and customer acknowledgements are separate. The API reports acknowledgement accepted/failed/not_applicable; temporary SMTP 4xx acknowledgement rejection has one bounded retry without duplicating the team notification.
- Gemini calls have a total deadline of at most 12 seconds in addition to the SDK timeout. Timeouts retain budget reservations safely. Concise grounded prompts reduce incomplete output risk; sanitized provider diagnostics contain no credentials or response bodies.
- Chat layering, input clearing, client deadlines and submit guards are included in this release.

## Root causes established

- Conversation routing previously required narrow exact phrases, so normal variations were treated as unsupported knowledge questions.
- Generic enquiries could rank industry chunks despite no industry being supplied.
- The repeated company-overview failure was Gemini invalid_response, not missing credentials. Direct source routing avoids model generation for that fact; incomplete-response diagnostics and tighter output instructions improve investigation and prevention.
- A short simplification often had no topic keyword and lost the general-conversation route.
- Lead collection consumed every message as the next field, and the human-contact branch reused completed lead keys.
- SMTP authentication and sender identity are separate from the recipient. Customer acknowledgement was previously absent, then could fail silently after team notification success; response status now distinguishes those outcomes.

## Verification

- Full validation passed: knowledge 32, retrieval 18, AI 71, API/email 22, GHL mocked integration 14; 157 total tests, zero failures. Existing four next/image lint warnings remain unrelated to chatbot behavior.
- The expanded 18-turn local retest returned without provider/invalid-response errors. Provider calls remain network-dependent; the enforced provider deadline bounds waiting, not guaranteed latency.
- Earlier visible-browser testing verified lead-stage interruption/cancellation and two real same-session test submissions: email acknowledgement accepted, then phone notification accepted without duplicate-key rejection.
- Strict evidence validation, source URL and chunk ID checks, origin validation, input bounds, rate limits and budget accounting remain active.

## Operational limits

SMTP acceptance does not establish inbox placement. Actual CRM sync depends on production GHL configuration; local GHL was disabled. Acknowledgements have bounded retry and visible failure status, not a durable delivery queue. No finite test establishes that every possible phrasing or injection attempt is handled. Production SMTP/GHL settings require their own deployment verification and are not changed by this release.
