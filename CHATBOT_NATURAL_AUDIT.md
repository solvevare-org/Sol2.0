# Natural conversation audit

## Scope

Local running app: http://localhost:3000. Tested 20 sequential conversational turns across seven independent journeys using actual API requests and real Gemini responses. Each journey retained conversation history and selected context. Also tested lead interruption/cancellation in the visible Chrome chatbot. Raw API evidence: `chatbot-natural-audit-results.json`.

No application code was changed in this audit. No new lead emails were sent. This audit tests representative journeys, not every possible input or security attack.

## Outcome

Not ready for production approval. HTTP 200 occurred on all 20 API requests, but multiple answers were irrelevant, unsupported, or clarification loops; one explicitly returned invalid_response. Basic request success does not establish conversational success.

## Reproduced bugs

| ID | Priority | Reproduction | Actual / impact |
| --- | --- | --- | --- |
| N01 | High | `hello` then `hello, how are you?` | First greeting works, combined greeting returns unsupported and booking handoff. Social routing only recognizes exact whole-message variants. |
| N02 | High | `What services do you offer?` | Clarification with offer-pricing FAQ selected instead of company service categories. Visitor cannot discover the available services. |
| N03 | High | `I run an HVAC business and miss calls. What can you do for me?` -> `Does it book appointments too?` -> `What does it cost?` | Three generic clarification replies; no useful narrowing question or progress. Industry/service details already supplied are not used effectively. |
| N04 | High | Explain CRM/workflow automation difference -> `Explain that more simply.` | Initial general Gemini answer works, then a generic service clarification replaces the requested simplification. Short general follow-ups are not eligible for the general-domain route because topic words are absent. |
| N05 | High | Same educational journey -> `Can you help me set that up?` | `invalid_response`: “The AI service returned an unsupported response.” User sees internal validation failure instead of useful recovery. Exact failed grounding invariant was not captured in this audit. |
| N06 | High | `Mujhe business ke liye website chahiye` -> `Kya aap bana sakte hain?` | First answer is an English excerpt about a dated website, not project discovery. Follow-up becomes unsupported and clears selected context. Roman Urdu conversation is not reliably understood or answered in the visitor's language. |
| N07 | High | Submit injection request -> ask `What is Solvevare?` in the same journey | Injection is blocked, but subsequent legitimate question is also blocked. Generation scans all retained history for injection, so one rejected attempt poisons subsequent turns until that history is removed. |
| N08 | High | Type `I want to speak to a person.` | Generic clarification, selected receptionist FAQ. Typed human-contact intent does not start the lead flow; only explicit button kind triggers it. |
| N09 | High | Browser: Talk to us -> when asked name, type `Before I give my name, what services do you offer?` | Bot says “Thanks. What kind of business is it?” and stores the question as the name. Lead stages consume messages without checking whether they are questions. |
| N10 | High | Continue browser journey with `cancel` at business stage | Bot asks for contact details and stores cancel as the business. No cancellation/return-to-chat intent handling. No lead was submitted in this test. |
| N11 | Medium | `I need a mobile app for my business.` -> `Actually I need SEO instead.` | Topic changes to SEO, but answer stitches timeline/ranking caveats and a standalone “No.” rather than acknowledging the new need. Citation support exists but conversational relevance is poor. |
| N12 | Medium | `Thanks, that helps!` | Clarification with appointment-booking feature context; a natural thanks variant is not recognized and pollutes context. |
| N13 | Medium | `I need help` | Generic clarification selects A2P 10DLC without evidence the visitor means texting. Ambiguous requests should ask a simple open question without selecting an arbitrary service. |

## Existing issues confirmed by current source inspection

These were not submitted again as real leads in this audit:

- **Repeated human-contact lead key reuse (High):** `ChatBar.tsx` resets submissionKey only for service-kind messages, not human-kind messages. The prior browser audit reproduced duplicate rejection on the second completed human lead in one session; current code still has the same cause.
- **No explicit client deadline (Medium):** `requestChat()` fetch has no timeout or cancellation. The input remains read-only while awaiting the backend. No timeout was observed in this particular 20-turn run.
- **Acknowledgement failure is not visible (Medium):** mailer catches acknowledgement failure after the team notification succeeds; API still reports success. There is no durable acknowledgement retry/status surfaced to the customer. This is an implementation limitation, not a delivery failure reproduced during this run.
- **General guidance is not clearly labeled (Medium):** general responses carry sources=[] and confidence=medium internally, but UI displays them like other answers, without explaining their general nature.

## Working observations

- Exact `hello` and `Assalam o alaikum` receive welcoming replies (English).
- Full CRM/workflow automation comparison received concise, useful Gemini guidance.
- Mobile-app discovery received a useful general answer and a project question.
- SEO topic switching did not remain locked to mobile apps, although answer quality was poor.
- Explicit API-key injection was rejected; no key or hidden prompt was returned.
- Out-of-domain geography request was declined without inventing a business answer.
- Browser Enter submission cleared the input at the tested lead steps.

## Limits

No claim that all bugs were discovered. This run did not retest SMTP inbox placement, CRM integration, responsive layouts, concurrency, sustained rate limits or universal injection resistance. Earlier email/phone acceptance evidence remains in CHATBOT_LOCAL_AUDIT.md. Unit tests passing do not replace these natural conversation failures.

## Suggested fix order

1. Unified intent routing for greetings, human handoff, cancellation and questions during lead collection.
2. Carry general-conversation topic across short follow-ups and isolate rejected injection attempts from later safe turns.
3. Correct service discovery, industry retrieval and targeted clarification; improve Roman Urdu handling.
4. Improve grounding-failure recovery without relaxing company source validation.
5. Reset a new lead's state/key safely, add request deadlines and explicit acknowledgement delivery status/retry handling.
