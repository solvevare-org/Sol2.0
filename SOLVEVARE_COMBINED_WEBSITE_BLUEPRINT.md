# Solvevare Website — Combined SEO & Service Pages Blueprint

**Consolidated specification:** Part 1 (service pages) + Part 2 (expanded services, industry pages, and location pages)  
**Implementation direction:** Next.js with `output: 'export'`, TypeScript, reusable React components, JSON content registries, and build-time validation.

## How to use this document

This is the single combined reference for the Solvevare website build. It contains the complete original service-page specification followed by the expansion specification.

### Combined scope

- **42 service pages** across the six service groups.
- **Industry hubs** plus only the approved service × industry combinations.
- **Location pages** for eligible services, controlled by a strict live/draft registry.
- One shared design system and reusable page templates/components.
- Static HTML output with SEO metadata, canonical validation, and segmented sitemaps.

### Precedence and reconciliation rules

1. Part 1 remains the source of truth for the visual design system, buyer snapshot, service-page section order, content rules, and original 34-service catalog.
2. Part 2 extends the catalog from 34 to 42 services and adds industry/location page requirements. Its new service list is additive; it does not replace the original 34.
3. Where Part 1 mentions an older industry URL pattern, use Part 2's explicit routes:
   - Industry hub: `/for/{industry}/`
   - Service × industry page: `/{group}/{service}/for/{industry}/`
   - Do not create group-level industry pages.
4. Location routes follow Part 2:
   - Service × state: `/{group}/{service}/{state}/`
   - Service × city: `/{group}/{service}/{state}/{city}/`
   - State hub: `/locations/{state}/`
   - City hub: `/locations/{state}/{city}/`
5. Part 2's stack recommendation is the final stack decision: Next.js static export is the preferred team choice; Astro remains an acceptable alternative only if the team explicitly chooses it.
6. Part 2's indexing gate and sitemap rules are mandatory for location pages. Draft location pages must be `noindex` and excluded from every sitemap.
7. Part 2 adds requirements to the homepage: problem-worded service labels, an industry row, and a persistent “Something else” chat option.
8. The folder trees in the source specifications describe the intended architecture. Because the selected implementation is Next.js, page layouts and components should be implemented as React/TypeScript files (`.tsx`) rather than standalone `.html` templates. Preserve the specified separation of content, components, layouts, routes, and validation scripts.

### Important unresolved items

- Confirm whether Solvevare offers Google Business Profile management before creating that service page.
- Confirm prices for the eight added services.
- Obtain lawyer review of each state's calling/texting rules before publishing that state as `live` (the source specification says Texas has already been reviewed).
- Write problem-worded homepage labels for all 42 services.
- A city location page must remain draft until a named, delivered client in that metro can be shown.
- Confirm the final content and route inventory against the live SEO plan before launch.

---

# Part 1 — Core Service Pages Specification

# Solvevare service pages: blueprint for AI-assisted build

This file tells you (the developer, and the AI coding tool you use, such as Claude Code or Antigravity) how to build every service page on solvevare.com. All 34 service pages use **one template** and **one content file per service**. Read this whole file before writing any page.

If you are an AI tool: treat this file as the spec. Follow the section order, the field limits and the content rules exactly. When a fact is missing, write a `[TO FILL: …]` placeholder. Never invent one.

---

## 1. What we are building

- One reusable **service page template** with 11 sections plus a fixed chat bar (section 4 of this file).
- One **content file per service** (JSON, YAML or MDX, whatever fits the stack) that fills the template (section 6).
- 34 services in 6 groups (section 9). Each page is written for **one buyer in one moment**, described in a "buyer snapshot" (section 5).

The look must match the new homepage (the "V3 simple" design): black and white, calm, lots of space, standard buttons, a chat bar at the bottom.

## 2. URLs

- Service page: `/{group-slug}/{service-slug}/`, for example `/gohighlevel/setup/`.
- Group slugs: `gohighlevel`, `ai-agents`, `marketing`, `software`, `go-to-market`, `cloud`.
- No `/pages/` in any URL. Trailing slash on every URL.
- Confirm the final routes against the existing SEO plan before launch (industry pages such as `/gohighlevel/for/hvac/` already have their own pattern).

## 3. Design system (match the homepage)

| Token | Value |
| --- | --- |
| Font | `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif` (load Inter 400/500/600/700 from Google Fonts) |
| Page background | `#F5F5F7` |
| Panels and cards | `#FFFFFF`, border `1px solid #E3E3E8`, radius 18–24px |
| Dark sections (how it works, final call to action, footer) | `#0B0B0C`, text `#FFFFFF`, secondary text `#CFCFCF` |
| Text | primary `#111111`, secondary `#3A3A3C`, muted `#6E6E73` (never lighter than this on light backgrounds) |
| Primary button | background `#111111`, white text, radius 8px, height 52px (44px in the header), hover lifts 2px |
| Secondary button | white background, `1px solid #C7C7CC`, black text |
| Content width | max 1200px, 24px side padding |
| Section spacing | 96px top and bottom on desktop, 64px on phones |
| H1 | `clamp(38px, 3.8vw, 52px)`, weight 700, letter-spacing -0.035em |
| H2 | `clamp(30px, 2.8vw, 40px)`, weight 700 |
| Body | 16–19px, line-height 1.55 |
| Logo | the real SV logo file (transparent PNG, already supplied) in a black rounded tile |

Rules:

- **Design for the phone first.** Most visitors arrive on a phone from ads or search. Every grid collapses to one column under 760px.
- No gradients, no emoji, no stock photos of people pointing at laptops. Icons are simple line icons.
- One primary action per page ("Get my … plan" or similar), repeated in the hero, pricing and final call to action.
- Text contrast at least 4.5:1.

## 4. The page template, top to bottom

This order is the standard landing-page order (hero, proof, problem, features, how it works, testimonials, pricing, FAQ, final call to action). It follows the order in which a buyer's questions come up. Do not reorder sections. A section may be left out only where noted.

### 4.1 Header (same on every page)
- Logo (links to the homepage), up to 3 links (Services, Pricing anchor, one more), one button.
- Button: "Talk to us", which opens the chat (4.12) with a "talk to a person" message.
- Sticky, translucent `#F5F5F7` with blur. On phones only the logo and the button show.

### 4.2 Hero (answers: "Do they do this, and do they get my problem?")
- Breadcrumb: Home / {Group} / {Service}.
- Eyebrow pill: the service name.
- **Headline: the outcome the buyer gets**, at most 12 words, must contain the service keyword (for example "GoHighLevel"). Never a slogan about Solvevare.
- Sub-line: at most 40 words. Names the buyer's moment, then what we do.
- Primary button (opens the chat with a plan request) and secondary button ("Book a 20-minute call", link https://calendly.com/solvevare).
- Trust line: 2–3 short facts with check icons (fixed price, timeline, price range).
- Visual, right side on desktop, below on phones: one of (a) the founder video with a play button, (b) an "Example" card showing the outcome happening (for example a lead arrives → text sent in 8 seconds → call booked), or (c) a real screenshot. An example card must carry a visible "Example" label.
- Layout: two columns, text column wider (about 60/40); stacks on phones.

### 4.3 Social proof strip (answers: "Are they real?")
- A thin row directly under the hero.
- Only facts we can stand behind: client logos **with written OK**, a real count, or company facts ("Registered in Wyoming, USA · Works US hours · Fixed prices").
- **Leave the section out** rather than show weak or invented proof.

### 4.4 The problem (answers: "Do they understand my situation?")
- H2 such as "Sound familiar?".
- Exactly 4 pairs: **Today** (the buyer's words, in quotes, muted grey) → **After** (the change, bold). Each pair resolves its own pain.
- Desktop: a two-column table-like panel with an arrow between columns. Phone: each "today" line above its "after" line.

### 4.5 Features and benefits (answers: "What exactly will I get?")
- H2 plus one line.
- **At most 6 cards** in a 3-column grid (1 column on phones). Card = icon, title (what it is), one line (why it matters to the buyer).
- Write benefits in the buyer's language. Technical terms (SPF, DKIM, API) only inside the one-liner, never as a card title, unless the buyer searched for that term.

### 4.6 How it works (answers: "Is it hard, and how long will it take?")
- Dark section. 3–4 steps in a row (one column on phones): when (day, week or step), title, one line.
- Show the slow parts starting first and something working early ("first automation live in week one").
- One line under the steps: what's included after launch, with a secondary button.

### 4.7 Testimonials and case studies (answers: "Has it worked for someone like me?")
- Up to 3 work cards: image slot (screenshot or Loom), client type (name only with OK), what we built, **result in numbers**.
- One client quote with name, role, company.
- Real work only. Until results exist, show `[TO FILL: result in numbers]`. Never invent results, names, quotes or ratings.

### 4.8 Pricing (answers: "What will it cost?") — anchor `#pricing`
- 1–2 option cards: name, price (exact, range or "from"), billing, 3–4 included items, a button. Main option on a black card.
- One line under the cards for a cheaper entry offer, an audit or a guarantee, if one exists.
- Prices only from the catalog (section 9). Unknown price: `[TO FILL: price]`.

### 4.9 FAQ (answers: "What could go wrong?")
- 4–6 questions in 2 columns (1 on phones). Always visible, not collapsed.
- Questions are the buyer's real worries (account ownership, existing work, what if you disappear, how long, who does the work). Answers 1–2 sentences.
- Under it: "Other {Group} services" as 3–6 outline buttons linking to sibling service pages.

### 4.10 Final call to action
- Dark band. Headline (outcome + time, for example "Get your GoHighLevel working this month."), one line on what happens next and how fast, the primary and secondary buttons again.

### 4.11 Footer (same on every page)
- "© 2026 Solvevare LLC · Registered in Wyoming, USA" and "(661) 548-4013 · info@solvevare.com".
- A trademark line where a third-party product is named, for example "GoHighLevel is a trademark of HighLevel, Inc. Solvevare is independent and not affiliated with HighLevel."
- 132px bottom padding so the chat bar never covers it.

### 4.12 Chat bar (fixed at the bottom of every page)
- White pill, 760px max width, 62px high, centered, 14px from the bottom; a round send button; caption "A real person from Solvevare reads every chat."
- Placeholder: "Ask anything about {service}".
- Conversation panel opens above the bar. Flow: the visitor's need → business type (and whether they already have the tool) → email or phone (validated) → "Thanks! A real person from our team will reply within [TO FILL: time]. Prefer to talk now? Call (661) 548-4013."
- Every primary button on the page opens this chat with a prefilled message, so a visitor at 10 pm can leave their details without booking a call.

## 5. The buyer snapshot (write this first for every service)

Every page is written for one buyer in one moment. Before writing any section, fill this snapshot. Then derive each section from it, using the mapping table below.

| Field | What to write |
| --- | --- |
| Who | Their role, business type and size |
| Trigger moment | The specific moment they go looking (time of day, what just went wrong) |
| Device and context | Usually a phone, often evening; where they came from (Google, Meta ad, Upwork, referral) |
| Already decided | What they've already chosen (for example "already pays for GoHighLevel"). Never spend page space selling this. |
| Burned by | What went wrong before (freelancer vanished, agency overcharged, tool half set up) |
| Questions in order | 5–7 questions, in the order they arise as they scroll |
| Deal-breakers | What makes them leave (no price, vague proof, forced call, slow on phone) |

### From snapshot to sections

| Section | Built from |
| --- | --- |
| Hero | The outcome that fixes the trigger moment; the service keyword visible; a way to ask right now |
| Proof strip | Their "are they real?" worry, answered only with true facts |
| Problem | Trigger moment and "burned by", in their words, each paired with the change |
| Features | Results they will notice, not the parts we install |
| How it works | Their worry about time and effort; slow parts first, an early win |
| Testimonials | A business like theirs, with a number |
| Pricing | The range and what's included, before any call |
| FAQ | Their deal-breakers and "burned by" worries, answered plainly |
| Final call to action and chat | What happens next and how fast, reachable at any hour |

### Worked example: GoHighLevel setup

- **Who:** Dana, a realtor in San Diego running a small team (herself, an overseas assistant, a part-time marketer).
- **Trigger moment:** Tuesday, 10 pm. She sees a buyer enquiry from Saturday that nobody answered; that lead called another agent.
- **Device and context:** phone, in bed; searched "gohighlevel expert setup for realtors" or tapped a Meta ad.
- **Already decided:** pays for GoHighLevel because her coach told her to. Do not explain what GoHighLevel is.
- **Burned by:** an Upwork freelancer built two workflows and vanished; texts started failing (A2P not approved).
- **Questions in order:** Do they do GoHighLevel and get my problem? Are they real? What exactly will I have at the end? How long will it take? Have they done it for someone like me? What will it cost? What if they disappear too?
- **Deal-breakers:** a vague "AI solutions" headline, no price, vague proof, having to book a call at 10 pm, a slow page on her phone.

Resulting page (reference copy; reuse its tone, not its words):

- Headline: "Your GoHighLevel, built to answer every lead in seconds."
- Sub-line: "You paid for GoHighLevel to stop losing leads. We build the pipeline, forms, calendar, texts and follow-up around how you sell, connect your ads and phone, and train your team. Fixed price, live in [TO FILL: 14] days."
- Buttons: "Get my setup plan" (opens chat) and "Book a 20-minute call". Trust line: Fixed price before we start · You own the account · Most setups $2,000–4,000.
- Problem pairs: "We've paid for it for months, and it's still half set up." → Fully built in [14] days, around how you actually sell. / "Leads come in at night. Nobody replies until morning." → Every new lead gets a text in seconds, day or night, with a link to book. / "Our texts keep getting blocked." → Your number is approved for texting, and your emails reach the inbox. / "The last freelancer disappeared halfway through." → One project manager, a written plan and a fixed price before we start.
- Steps: Day 1 call and audit · Day 2 plan and fixed price · Days 3–12 build, slow parts first · Days 13–14 test, train, go live.
- Pricing: Setup $2,000–4,000 one time; monthly support $1,000–2,000; "Already built but broken? Start with a $400–750 audit."
- FAQ: Who owns the account? Do I need an account first? How long does it take? I've already started building, do we start over? Who does the work? What if something breaks after launch?

## 6. Content file format (one per service)

Use this shape (shown as JSON; YAML or MDX front matter is fine). Field limits are hard limits.

```json
{
  "slug": "setup",
  "group": "gohighlevel",
  "name": "GoHighLevel setup",
  "url": "/gohighlevel/setup/",
  "seo": { "title": "≤60 chars", "description": "≤155 chars" },
  "buyer": {
    "who": "", "trigger_moment": "", "device_context": "",
    "already_decided": "", "burned_by": "",
    "questions": ["5–7 items, in scroll order"],
    "deal_breakers": [""]
  },
  "hero": {
    "eyebrow": "service name",
    "headline": "≤12 words, outcome, contains keyword",
    "subline": "≤40 words",
    "primary_cta": { "label": "≤4 words", "chat_message": "" },
    "secondary_cta": { "label": "Book a 20-minute call", "href": "https://calendly.com/solvevare" },
    "trust_facts": ["2–3 items, ≤5 words each"],
    "visual": { "type": "founder_video | example_card | screenshot", "notes": "" }
  },
  "proof_strip": { "show": true, "items": ["only true facts"] },
  "problem": { "heading": "", "pairs": [{ "today": "buyer's words", "after": "the change" }] },
  "features": { "heading": "", "intro": "", "cards": [{ "icon": "", "title": "≤5 words", "benefit": "≤16 words" }] },
  "how_it_works": { "heading": "", "intro": "", "steps": [{ "when": "", "title": "≤5 words", "text": "≤22 words" }], "after_launch": "" },
  "testimonials": {
    "cases": [{ "client_type": "", "built": "", "result": "[TO FILL: result in numbers]", "media": "screenshot | loom" }],
    "quote": { "text": "[TO FILL]", "name": "[TO FILL]", "role": "[TO FILL]", "company": "[TO FILL]" }
  },
  "pricing": {
    "options": [{ "name": "", "price": "", "billing": "", "includes": ["3–4 items"], "cta": "" }],
    "footnote": ""
  },
  "faq": { "items": [{ "q": "", "a": "≤2 sentences" }], "related": ["sibling service slugs"] },
  "final_cta": { "headline": "", "line": "", "primary_label": "", "secondary_label": "Book a 20-minute call" },
  "chat": { "placeholder": "Ask anything about …", "first_reply": "", "collects": ["business type", "email or phone"] }
}
```

Counts: problem pairs exactly 4; feature cards 3–6; steps 3–4; cases up to 3; pricing options 1–2; FAQ 4–6; related 3–6.

## 7. Content rules (for the AI writing copy)

1. **Write for the buyer in the snapshot**, in their words. Plain English, short sentences, no jargon in headings.
2. **Never invent facts.** No made-up results, statistics, client names, logos, quotes, ratings, guarantees, team sizes or timelines. Use `[TO FILL: …]` instead.
3. **Prices come only from the catalog** in section 9. Otherwise `[TO FILL: price]`.
4. **Timelines are placeholders** until Solvevare confirms them: write `[TO FILL: 14] days`.
5. **Client names and logos only with written OK.** Until then, use the client type ("a realty team").
6. No hype words: "revolutionary", "seamless", "cutting-edge", "unlock", "leverage", "world-class", "game-changer".
7. Name third-party products accurately (GoHighLevel, Meta, Google Ads, AWS) and add the trademark line in the footer.
8. Every page keeps the same voice: calm, direct, specific, confident without boasting.

## 8. Build and check steps (for each service)

1. Read the service's entry in section 9.
2. Write the buyer snapshot (section 5). Treat the catalog's seed as a starting assumption.
3. Write each section from the snapshot using the mapping table.
4. Save the content file at `content/services/{group}/{slug}.json` (or the stack's equivalent).
5. Check before marking done:
   - [ ] Headline is an outcome, ≤12 words, contains the service keyword.
   - [ ] Every section is in the template order; counts and length limits are met.
   - [ ] No invented numbers, names, quotes or prices; every unknown is `[TO FILL: …]`.
   - [ ] The primary button text is the same in the hero, pricing and final call to action.
   - [ ] Page works at 390px wide; nothing overflows; buttons are at least 44px tall.
   - [ ] Related services link to real sibling pages.
   - [ ] SEO title and description are within length.

## 9. Service catalog

Seeds are starting assumptions for the buyer snapshot. Confirm them against real sales calls. Prices marked "known" come from Solvevare's own plans; everything else is `[TO FILL: price]`.

### GoHighLevel (`/gohighlevel/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| GoHighLevel setup | `setup` | Service business owner who pays for GoHighLevel but it's half built | A paid lead went cold with no reply | Known: $2,000–4,000 one time |
| Workflows and automation | `workflows` | Owner or ops manager with GoHighLevel live but doing follow-up by hand | Team keeps forgetting follow-ups; no-shows pile up | [TO FILL: price] |
| Fix my GoHighLevel | `fix` | Owner whose account was built by someone else and now breaks | Automations misfire or stopped; builder unreachable | Known: $400–750 audit |
| Move to GoHighLevel | `migration` | Business on Podio, Keap, HubSpot or spreadsheets switching to GoHighLevel | Old tool's renewal is due or it no longer fits | Known: $1,500–3,500 |
| Texting approval (A2P 10DLC) | `a2p-10dlc` | Owner whose texts are blocked or registration was rejected | Texts stopped delivering; campaign rejected | Known: $400–750 |
| Funnels and forms | `funnels` | Owner running ads to a weak page or a form not connected to the CRM | Ad spend going out, few enquiries | [TO FILL: price] |
| Monthly GoHighLevel support | `support` | Owner whose account is built but needs ongoing changes | Keeps waiting on freelancers for small changes | Known: $1,000–2,000 a month |

### AI agents (`/ai-agents/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| AI receptionist | `receptionist` | Home-service or clinic owner who misses calls during jobs or after hours | Realised missed calls went to a competitor | [TO FILL: price] |
| AI caller | `caller` | Sales team or owner with a list of leads nobody has time to call | Leads sit uncalled for days | [TO FILL: price] |
| Website chatbot | `chatbot` | Owner whose site gets traffic but few enquiries | Visitors leave without contacting | [TO FILL: price] |
| SMS and WhatsApp agent | `sms-whatsapp` | Business whose customers message rather than call | Messages pile up unanswered overnight | [TO FILL: price] |
| AI workflows | `workflows` | Ops lead doing repetitive admin across tools | Staff hours lost to copy-paste work | [TO FILL: price] |
| Lead follow-up | `lead-follow-up` | Owner whose leads go cold after the first contact | Reviewing pipeline and seeing dozens of untouched leads | Known: speed-to-lead $450–600 |
| Data and reports | `reports` | Owner who can't see which ads or channels pay off | Monthly review with numbers in five places | [TO FILL: price] |

### Marketing (`/marketing/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| Meta ads | `meta-ads` | Service business spending on Facebook and Instagram with unclear return | Cost per lead rising, leads poor quality | [TO FILL: price] |
| Pixel and Conversions API | `meta-tracking` | Advertiser or agency whose Meta results look wrong | Meta reports leads the CRM doesn't show | Known: $900–1,500 setup |
| Google Ads | `google-ads` | Local business wanting calls from search | Competitors show up above them | [TO FILL: price] |
| SEO | `seo` | Business invisible in search for its own services | Searched their service and didn't appear | [TO FILL: price] |
| Email marketing | `email` | Business with a list it never emails | Past customers not coming back | [TO FILL: price] |
| SMS marketing | `sms` | Business with consented customer numbers | Slow week, wants a promotion out fast | [TO FILL: price] |

### Software and websites (`/software/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| Custom CRM | `custom-crm` | Company that has outgrown off-the-shelf CRMs | Workarounds and spreadsheets around the CRM | [TO FILL: price] |
| Custom software | `custom-software` | Business with a process no tool handles | A manual process is blocking growth | [TO FILL: price] |
| Website | `website` | Service business with an outdated or slow site | Site embarrasses them on a sales call | [TO FILL: price] |
| Online store | `online-store` | Product business selling offline or on a weak store | Wants to sell online before a season | [TO FILL: price] |
| Mobile app | `mobile-app` | Business whose customers or staff need an app | Customers asking for an app; competitors have one | [TO FILL: price] |
| Integrations and APIs | `integrations` | Team whose tools don't talk to each other | Data entered twice; errors between systems | [TO FILL: price] |
| White-label for agencies | `white-label` | Marketing agency that sold more than it can build | Signed clients waiting on fulfilment | [TO FILL: price] |

### Go-to-market (`/go-to-market/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| Market research | `market-research` | Founder entering a new market or niche | Planning a launch with no data | [TO FILL: price] |
| Offer and pricing | `offer-pricing` | Owner whose offer isn't converting | Prospects say "too expensive" or don't reply | [TO FILL: price] |
| 90-day sales plan | `sales-plan` | Owner with no steady way to win clients | Revenue depends on one client or referrals | [TO FILL: price] |

### Cloud and hosting (`/cloud/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| AWS setup | `aws` | Company moving an app to AWS or setting it up properly | Launching or scaling an app | [TO FILL: price] |
| Hosting and servers | `hosting` | Business whose site or app is slow or goes down | Outage or slow site during a busy period | [TO FILL: price] |
| Server migration | `migration` | Company moving hosts or to the cloud | Hosting contract ending or costs too high | [TO FILL: price] |
| Backups and security | `backups-security` | Business with no tested backups | A scare: hack attempt, lost data or failed update | [TO FILL: price] |

## 10. Open items for Solvevare to confirm

- Timelines per service, days of support after launch, and chat reply time.
- Real results, screenshots, quotes and client permissions for every testimonial slot.
- Prices marked `[TO FILL: price]`.
- Final URLs against the SEO plan.
- Founder video (60–90 seconds) for the hero, or which pages use an example card instead.

---

# Part 2 — Expanded Services, Industry Pages & Location Pages

This part extends the 34-service specification above to 42 services and adds the industry and location SEO layers. All Part 1 design, template, buyer-snapshot, and content rules continue to apply unless explicitly superseded here.

---

## 1. Eight services to add

The current 34 are named for **what Solvevare does**. A visitor scans the homepage for **their own situation**. These eight close that gap — each one is a thing people already search for by name, and each is work Solvevare already does.

### Add to AI agents (`/ai-agents/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| Missed call text back | `missed-call-text-back` | Owner whose phone goes unanswered on jobs or after hours | Saw three missed calls and no voicemails | [TO FILL: price] |
| Appointment booking | `appointment-booking` | Owner losing time to no-shows and phone tag | A full calendar day where half didn't show | [TO FILL: price] |

`missed-call-text-back` is the phrase people actually search — more than "missed call recovery" or "AI receptionist". It is currently buried inside `receptionist` and `lead-follow-up`. Give it its own page and link the three together.

### Add to Marketing (`/marketing/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| Google reviews and reputation | `reviews` | Local business with fewer or worse reviews than the competitor ranking above them | Lost a job and found the competitor had 200 reviews to their 11 | [TO FILL: price] |
| Cold email outreach | `cold-email` | Owner who needs pipeline and has no steady source of it | A quiet month with nothing booked | [TO FILL: price] — Outbound Solutions offer |
| Database reactivation | `database-reactivation` | Business sitting on an old list of past enquiries | Realised hundreds of old leads were never followed up | [TO FILL: price] |
| Google Business Profile | `google-business-profile` | Local business not showing in the map pack | Searched their own service and saw competitors on the map, not them | [TO FILL: price] — **confirm Solvevare offers this before building** |

### Add to GoHighLevel (`/gohighlevel/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| SaaS mode setup | `saas-mode` | Agency wanting to resell GoHighLevel under its own brand | Decided to productise and charge monthly | [TO FILL: price] |

`gohighlevel saas mode` already draws impressions in Search Console with no page behind it.

### Add to Go-to-market (`/go-to-market/`)

| Service | Slug | Buyer seed | Trigger seed | Price |
| --- | --- | --- | --- | --- |
| Lead lists and prospect data | `lead-lists` | Owner or sales lead with no list to work | Sales team idle with nobody to call | [TO FILL: price] |

**New total: 42 services.** `google-business-profile` needs confirming; the other seven are work already being done.

### One deliberate omission

No separate `landing-pages` service. It would compete with `gohighlevel/funnels` and `software/website` for the same searches, and splitting one intent across three pages is exactly what went wrong on the old site. Landing pages are a bullet inside `funnels`.

---

## 2. Stopping the bounce: problem-worded entry points

Adding services is only half of it. The other half is that **"GoHighLevel setup" only clicks for someone who already knows GoHighLevel.** A contractor losing calls does not scan for "AI receptionist" — he thinks *"my phone rings and nobody picks up."*

### 2.1 Dual labels on the homepage buttons

Every service button carries the problem in the buyer's words, with the service name underneath in smaller muted text. The problem line is what they scan; the service name is what they confirm.

| Button (what they scan) | Service underneath |
| --- | --- |
| "My phone rings and nobody answers" | AI receptionist |
| "Leads go cold before we call back" | Missed call text back |
| "People book then don't show up" | Appointment booking |
| "I'm paying for GoHighLevel and it's half built" | GoHighLevel setup |
| "My texts stopped getting delivered" | Texting approval (A2P 10DLC) |
| "Someone built my CRM and now it's broken" | Fix my GoHighLevel |
| "My ads cost more every month" | Meta ads |
| "Nobody finds us on Google" | SEO |
| "Competitors have 200 reviews, we have 11" | Google reviews and reputation |
| "We have no one to call" | Lead lists and prospect data |
| "Hundreds of old leads nobody followed up" | Database reactivation |
| "Our tools don't talk to each other" | Integrations and APIs |
| "Our site is slow and goes down" | Hosting and servers |
| "I sold more than I can build" | White-label for agencies |

Write one for all 42. Rule: the problem line is something the buyer would say out loud to a friend. No product names in it unless they already own the product.

### 2.2 An "I run a…" row

Directly under the service buttons, a single row of industry buttons: **HVAC · Plumbing · Roofing · Electrical · Cleaning · Garage door · Med spa · Dental · Real estate · Law firm · Gym · Accounting**.

Clicking one goes to that industry's hub page (section 3). This is the catch for the visitor who sees 42 buttons and recognises none of them — they always know what business they are in.

### 2.3 Keep "Something else"

The existing "Something else" button opens the chat. Keep it last, always visible, never styled as a primary action.

---

## 3. Industry pages

Rahat's folder structure has no industry layer. The SEO plan does, and it is the highest-converting layer on the site — a contractor reading a page about his own trade converts far better than one reading a generic service page.

### 3.1 URLs

```
/for/{industry}/                          industry hub — "Solvevare for HVAC companies"
/{group}/{service}/for/{industry}/        service × industry leaf
```

**One industry route per service, and one hub. Nothing else.** Do not also create `/{group}/for/{industry}/` — a group-level industry page would compete with its own service-level children for the same query. This exact duplication is what put 162 pages into "Alternate page with proper canonical" on the current site.

### 3.2 Which combinations to build

Not every service × industry is a real search. Build only where the offer is real:

| Service | Industries |
| --- | --- |
| `receptionist`, `missed-call-text-back`, `appointment-booking` | HVAC, plumbing, roofing, electrical, cleaning, garage door, med spa, dental, law firm, real estate |
| `setup`, `workflows`, `fix` | HVAC, plumbing, roofing, med spa, dental, law firm, real estate, gym, accounting |
| `meta-ads`, `google-ads`, `seo`, `reviews` | HVAC, plumbing, roofing, med spa, dental, law firm, real estate, gym |
| `caller`, `database-reactivation`, `cold-email` | real estate, med spa, gym, insurance, solar, agencies |
| Everything else | **National only. No industry pages.** |

### 3.3 Naming rule — use the buyer's vocabulary, not ours

The title and H1 lead with the word the industry already uses. The product name is a supporting detail.

```
✗ "AI Receptionist for HVAC Companies"
✓ "HVAC Answering Service That Never Sends a Caller to Voicemail"
   URL stays /ai-agents/receptionist/for/hvac/

✗ "GoHighLevel for HVAC"
✓ "HVAC Marketing and CRM Systems That Book More Jobs"
```

Contractors search *"answering service"*, not *"AI receptionist"*. They have never heard of GoHighLevel. A page that leads with GoHighLevel is a page written for other agencies.

### 3.4 What must be different on each industry page

The Part 1 template applies, with these sections carrying genuinely trade-specific content:

- **Problem pairs (4.4)** — the actual calls that trade gets. HVAC: no-cool call at 6pm in August. Roofing: hail storm surge, insurance claim intake. Cleaning: recurring-service frequency, property size.
- **Features (4.5)** — the real qualification fields for that trade. HVAC: system type, age, warranty, is it cooling at all. Roofing: damage type, insurance carrier, property address, urgency. This section is what makes ten industry pages non-identical.
- **How it works (4.6)** — the integrations that trade uses: ServiceTitan, Housecall Pro, Jobber for the trades; Dentrix or Open Dental for dental.
- **Testimonials (4.7)** — a client in that trade, or `[TO FILL]`.
- **FAQ (4.9)** — real objections from that trade.

---

## 4. Location pages

### 4.1 The rule this structure exists to enforce

The old site had 27,619 location pages producing two non-brand clicks in 28 days. They failed Google's doorway test: *swap the city name; if nothing else on the page has to change, the page fails.*

So the structure below **generates location pages freely but publishes them selectively.** Every location page gets built; only the ones carrying genuinely unique content get indexed. The build enforces this — it is not a thing anyone has to remember.

### 4.2 Which services get location pages

| Tier | Services | Locations |
| --- | --- | --- |
| **A — state and city** | `meta-ads`, `google-ads`, `seo`, `reviews`, `google-business-profile`, `cold-email`, `sms`, `email`, `receptionist`, `missed-call-text-back`, `caller` | state + city |
| **B — state only** | `a2p-10dlc`, `database-reactivation`, `appointment-booking` | state only |
| **C — never** | all `cloud`, all `software`, all `go-to-market` except `lead-lists`, and the GoHighLevel technical services (`setup`, `workflows`, `fix`, `migration`, `funnels`, `support`, `saas-mode`) | none |

Tier C exists because nobody searches "AWS setup in Tulsa" or "GoHighLevel migration in Phoenix". Those buyers search nationally. A city page for them is a doorway page by definition.

**The test for any new addition:** say the query out loud. Is the head noun a thing a business buys (*marketing agency*, *answering service*, *SEO company*)? Then a city works. Is it a technical service bought nationally? Then it does not.

### 4.3 URLs

```
/{group}/{service}/{state}/                   /marketing/seo/texas/
/{group}/{service}/{state}/{city}/            /marketing/seo/texas/houston/
/locations/{state}/                           state hub — links every live service in that state
/locations/{state}/{city}/                    city hub
```

Trailing slash everywhere. No `/pages/`. No `in-{slug}` pattern — that was the old generator's shape and 51 of those links per page currently point at files that do not exist.

### 4.4 The gate — `locations.json`

This is the mechanism. One registry file controls what exists, what is indexed, and what the build refuses to publish.

```json
{
  "texas": {
    "name": "Texas",
    "abbr": "TX",
    "status": "live",
    "unique": {
      "regulation": "Texas Business & Commerce Code ch. 302 — telemarketing registration and the state no-call list. Lawyer-reviewed Dec 2026.",
      "seasonality": "Cooling season Apr–Oct; Gulf hurricane season Jun–Nov drives roofing claim volume.",
      "market_note": "[TO FILL: source]"
    },
    "cities": {
      "houston":  { "name": "Houston",  "status": "live",  "proof_client": "[TO FILL: client name or type]" },
      "dallas":   { "name": "Dallas",   "status": "draft", "proof_client": null },
      "austin":   { "name": "Austin",   "status": "draft", "proof_client": null }
    }
  }
}
```

**Build rules — enforce these in `scripts/validate-locations.js`, and fail the build when broken:**

| Rule | Effect |
| --- | --- |
| `status: "live"` | Page renders, is indexed, appears in the sitemap |
| `status: "draft"` | Page renders at its URL with `<meta name="robots" content="noindex">`, **excluded from every sitemap** |
| A **state** cannot be `live` with an empty `unique.regulation` | Build fails |
| A **city** cannot be `live` with `proof_client: null` | Build fails |
| No location page may be in a sitemap unless `status: "live"` | Build fails |

This gives Rahat scale in the codebase and discipline in the index. Generate all 50 states and every metro if you want — only the ones that earned it get submitted to Google. Flipping a page live is a one-word change once the proof exists.

### 4.5 What makes a state page genuinely different

The strongest per-state differentiator Solvevare has is **regulation**, and it is real: calling and texting rules vary by state, and Solvevare has already had a lawyer review the Texas rules used on the Texas pages.

Each live state page must carry, as visible content and not boilerplate:

1. **The calling/texting rules for that state** — state telemarketing registration, mini-TCPA where one exists (Florida's FTSA, Oklahoma, Washington, Maryland), state no-call list, permitted calling hours. Lawyer-reviewed before it goes live.
2. **Licensing for the relevant trades in that state** where the page is industry-linked — Texas TDLR, California CSLB, Florida DBPR.
3. **Seasonality** where it affects the service — cooling season, storm season, heating season.
4. **A state-specific FAQ** — two or three questions a business in that state actually asks.

Write these once per state, reuse across that state's service pages. The *combination* of state facts and service content is what differs per page.

### 4.6 What makes a city page genuinely different

Far less is naturally different between Houston and Dallas than between Texas and Illinois. So the bar is higher and simpler:

**A city page goes live only when a named, delivered client in that metro appears on it.** Nothing else clears the doorway test at city level.

Until then the page exists, renders, is `noindex`, and does its real job: **sales collateral.** When cold outreach lands and the owner clicks through, a page saying "we work with Houston HVAC companies" is what converts the click. It does not need to rank to do that.

The sequence is: outbound → first client in that metro → case study → flip `status` to `live`. Not: publish the page and hope.

### 4.7 Which states and metros to start with

Ten states, three metros each. Seeded as `draft`; promote as proof arrives.

| State | Metros |
| --- | --- |
| Texas | Houston, Dallas–Fort Worth, San Antonio |
| Florida | Miami, Tampa, Orlando |
| California | Los Angeles, San Diego, San Francisco |
| Arizona | Phoenix, Tucson, Mesa |
| Georgia | Atlanta, Augusta, Savannah |
| North Carolina | Charlotte, Raleigh, Greensboro |
| Tennessee | Nashville, Memphis, Knoxville |
| Nevada | Las Vegas, Reno, Henderson |
| New York | New York City, Buffalo, Rochester |
| Illinois | Chicago, Aurora, Naperville |

---

## 5. Folder structure to add

Drop these into the structure Rahat proposed. Everything else in it stays as is.

```
src/
├── content/
│   ├── industries/
│   │   ├── _industries.json          registry: slug, name, trade vocabulary, field-service tools
│   │   ├── hvac.json                 hub page content
│   │   ├── plumbing.json
│   │   ├── roofing.json
│   │   ├── electrical.json
│   │   ├── cleaning.json
│   │   ├── garage-door.json
│   │   ├── med-spa.json
│   │   ├── dental.json
│   │   ├── real-estate.json
│   │   ├── law-firm.json
│   │   ├── gym.json
│   │   └── accounting.json
│   │
│   ├── locations/
│   │   ├── locations.json            THE GATE — states, cities, status, unique content, proof
│   │   └── states/
│   │       ├── texas.json            regulation, licensing, seasonality, state FAQ
│   │       ├── florida.json
│   │       └── …
│   │
│   └── combinations/
│       └── overrides/                optional hand-written copy for a specific page
│           └── seo-texas-houston.json
│
├── layouts/
│   ├── IndustryLayout.html
│   └── LocationLayout.html
│
└── pages/
    ├── industry-hub.html
    ├── service-industry.html
    ├── service-location.html
    └── location-hub.html

scripts/
├── validate-locations.js             fails the build on an ungated live page
├── validate-industries.js
└── generate-sitemaps.js              replaces generate-sitemap.js (see section 6)

dist/
├── for/
│   ├── hvac/index.html
│   └── …
├── locations/
│   └── texas/
│       ├── index.html
│       └── houston/index.html
├── marketing/seo/texas/index.html
├── marketing/seo/texas/houston/index.html
└── ai-agents/receptionist/for/hvac/index.html
```

---

## 6. Sitemaps

Split by type, as Sufi wants. A sitemap index at the root pointing at four children:

```
/sitemap.xml                 index only
/sitemap-core.xml            homepage, 6 group hubs, 42 service pages
/sitemap-industries.xml      industry hubs + live service × industry pages
/sitemap-locations.xml       LIVE locations only — never a draft
/sitemap-content.xml         blog, comparison pages, case studies
```

Rules, enforced by `generate-sitemaps.js`:

- A URL enters a sitemap only if it returns 200, is not `noindex`, and self-canonicalises to itself exactly.
- Never submit a URL that 404s. The current site has 102 dead URLs inside its sitemap, which is why Google crawls it less.
- One sitemap per type, submitted once, in the **domain property** — not the URL-prefix one, and not both.

---

## 7. Stack — answering Rahat

**Use a static site generator. Not a hand-rolled `build.js`.**

At 42 services × industries × locations, the page count runs into the hundreds, all generated from JSON. A custom build script will work until it doesn't, and the failure mode is silent — wrong canonicals, pages missing from the sitemap, drafts leaking into the index. All three happened on the current site.

Either of these is fine:

- **Next.js with `output: 'export'`** — static HTML out, no server needed, and Rahat already knows it. Use `generateStaticParams` over the JSON registries.
- **Astro** — lighter for a pure content site with no app behaviour, ships almost no JavaScript, and is faster to learn than Next.

Next.js is the safer team choice because Rahat knows it. There is no SEO advantage to server-side rendering here — these are static pages; exported HTML and SSR look identical to Google, and the export is cheaper to host.

**On component reuse: yes, exactly as proposed.** One template, one JSON content file per page, components shared across all of them. That is already how Part 1 is specced, and it is what makes 400 pages maintainable by one person. The location and industry layers use the same template with extra sections — not new templates.

---

## 8. Open items

- Confirm Solvevare offers Google Business Profile management before building that page.
- Prices for the eight new services.
- Lawyer review of calling/texting rules for each state before it goes `live` — Texas is done.
- Problem-worded labels written for all 42 services.
- The first metro with a named client, to become the first `live` city page.
