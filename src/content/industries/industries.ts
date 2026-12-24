import type { ServiceCatalogItem } from "@/content/services/catalog";
import { getServicePageContent, type ServicePageContent } from "@/content/services/pages";

export type IndustryRegistryItem = {
  slug: string;
  name: string;
  primaryKeyword: string;
  hubHeadline: string;
  hubDescription: string;
  seoDescription: string;
  buyerMoment: string;
  workflow: string;
  exampleStart: string;
  keyDetails: string;
  feature: { title: string; benefit: string };
  problems: Array<{ today: string; after: string }>;
  faq: { question: string; answer: string };
  pageLead: Record<string, string>;
};

const servicePageLeads: Record<string, string> = {
  receptionist: "give incoming calls a clear next step",
  "missed-call-text-back": "follow up appropriately after an unanswered call",
  "appointment-booking": "coordinate appointment requests around service needs",
  setup: "organize CRM records around the way work is handled",
  workflows: "make routine follow-up easier to manage",
  fix: "find the cause of a broken CRM process",
  "meta-ads": "align advertising with the service and buyer",
  "google-ads": "connect search intent to the right service information",
  seo: "make service information easier to find and navigate",
  reviews: "invite honest feedback through a consistent process",
  caller: "structure outreach around an approved prospect list",
  "database-reactivation": "review old contacts before reconnecting",
  "cold-email": "make prospect messages relevant to the market",
};

const servicePageTitles: Record<string, string> = {
  receptionist: "AI Call Handling",
  "missed-call-text-back": "Missed Call Follow-Up",
  "appointment-booking": "Appointment Booking",
  setup: "CRM Setup",
  workflows: "CRM Workflows",
  fix: "CRM Repair",
  "meta-ads": "Meta Ads",
  "google-ads": "Google Ads",
  seo: "SEO Services",
  reviews: "Review Management",
  caller: "AI Caller",
  "database-reactivation": "Database Reactivation",
  "cold-email": "Cold Email Outreach",
};

const servicePageDescriptions: Record<string, string> = {
  receptionist: "plan call handling, caller details, and human handoffs",
  "missed-call-text-back": "set rules for eligible missed calls and replies",
  "appointment-booking": "define booking questions, availability, and exceptions",
  setup: "organize records, pipeline stages, and follow-up needs",
  workflows: "map triggers, decision rules, and stop conditions",
  fix: "trace a broken workflow, form, or account behavior",
  "meta-ads": "align the offer, audience, creative, and lead path",
  "google-ads": "organize search intent, landing pages, and enquiry tracking",
  seo: "map service searches to useful, well-structured pages",
  reviews: "plan fair review requests and response ownership",
  caller: "define an approved call purpose, list, and handoff",
  "database-reactivation": "check contact eligibility and relevant next steps",
  "cold-email": "set target criteria, relevant messages, and reply handling",
};

const profiles: IndustryRegistryItem[] = [
  {
    slug: "hvac",
    name: "HVAC",
    primaryKeyword: "HVAC business services",
    hubHeadline: "Organize HVAC enquiries around the service call.",
    hubDescription: "HVAC teams handle requests that depend on the equipment, reported issue, property, and urgency. These service pages focus on capturing useful details and routing the next step without assuming a particular dispatch or field-service system.",
    seoDescription: "Explore HVAC services for call handling, CRM, advertising, and follow-up. Confirm project scope and system support with Solvevare.",
    buyerMoment: "An HVAC enquiry may start with a no-heat, no-cooling, maintenance, or installation question.",
    workflow: "equipment details, the reported issue, property location, and the next service decision",
    exampleStart: "HVAC service enquiry",
    keyDetails: "system type, symptom, service address, and urgency",
    feature: { title: "Service-call details", benefit: "Collect the equipment and issue information the team needs to review a request." },
    problems: [
      { today: "“A caller describes a heating or cooling problem while the team is in the field.”", after: "Record the reported symptom and service address for an appropriate review." },
      { today: "“A maintenance request and an urgent repair enter the same queue.”", after: "Use agreed categories to distinguish the request before assigning a next step." },
    ],
    faq: { question: "Can the workflow diagnose HVAC equipment?", answer: "No diagnosis is implied. Collect reported details and route technical or safety questions to a qualified person." },
    pageLead: servicePageLeads,
  },
  {
    slug: "plumbing",
    name: "Plumbing",
    primaryKeyword: "plumbing business services",
    hubHeadline: "Make plumbing requests easier to qualify and route.",
    hubDescription: "Plumbing enquiries can differ by fixture, property, access, and whether a problem is ongoing. The service options below help structure intake and follow-up while leaving diagnosis and service decisions with the business.",
    seoDescription: "Explore plumbing services for enquiry handling, CRM, advertising, and follow-up, with scope confirmed for each project.",
    buyerMoment: "A plumbing request may concern a repair, installation, inspection, or an active issue at a property.",
    workflow: "the type of plumbing request, property details, access, and a human service decision",
    exampleStart: "Plumbing service request",
    keyDetails: "fixture or issue, property address, access, and requested service",
    feature: { title: "Request qualification", benefit: "Separate the reported issue and access details from technical diagnosis." },
    problems: [
      { today: "“The first message says something is leaking but gives no location.”", after: "Ask for the property and fixture details needed to route the request." },
      { today: "“Installation enquiries and repair calls get mixed together.”", after: "Classify the request using the business's agreed service categories." },
    ],
    faq: { question: "Can an automated system decide whether a plumbing issue is urgent?", answer: "Urgency rules must be set by the business; safety concerns and uncertain situations should go to a person." },
    pageLead: servicePageLeads,
  },
  {
    slug: "roofing",
    name: "Roofing",
    primaryKeyword: "roofing business services",
    hubHeadline: "Structure roofing enquiries from first inspection to follow-up.",
    hubDescription: "Roofing teams may receive inspection, repair, replacement, or property-damage enquiries. These pages focus on gathering the details a business chooses to review, without assuming insurance outcomes or local project history.",
    seoDescription: "Review Solvevare services for roofing enquiries, CRM workflows, advertising, and customer follow-up.",
    buyerMoment: "A roofing enquiry may follow a visible issue, a planned replacement, or a request to inspect a property.",
    workflow: "the property, roof concern, requested work, and the next inspection or estimate decision",
    exampleStart: "Roofing enquiry",
    keyDetails: "property location, reported roof issue, requested work, and preferred next step",
    feature: { title: "Property context", benefit: "Collect the location and reported roof concern before assigning follow-up." },
    problems: [
      { today: "“A property owner asks for help but does not explain the roof issue.”", after: "Capture the concern and property details for a qualified review." },
      { today: "“Inspection requests and replacement enquiries need different follow-up.”", after: "Route requests according to the work the customer is asking about." },
    ],
    faq: { question: "Can a workflow assess roof damage or insurance coverage?", answer: "No assessment or coverage decision is implied; those questions belong with the roofing business and relevant professionals." },
    pageLead: servicePageLeads,
  },
  {
    slug: "electrical",
    name: "Electrical",
    primaryKeyword: "electrical business services",
    hubHeadline: "Route electrical enquiries with the right context.",
    hubDescription: "Electrical businesses handle service, repair, installation, and project questions with different requirements. These pages help define what information can be collected and which requests must be reviewed by a qualified person.",
    seoDescription: "Explore electrical business services for enquiry routing, CRM setup, advertising, and follow-up processes.",
    buyerMoment: "An electrical enquiry may describe a repair, installation, inspection, or a concern that needs a person to assess.",
    workflow: "the requested electrical work, property context, access, and a qualified human handoff",
    exampleStart: "Electrical service enquiry",
    keyDetails: "reported issue, requested work, property, and contact preference",
    feature: { title: "Qualified handoff", benefit: "Keep technical, safety-sensitive, or unclear questions with a person." },
    problems: [
      { today: "“A technical question arrives through a general contact form.”", after: "Collect the request and route it for qualified review rather than guessing." },
      { today: "“Installation and repair requests need different information.”", after: "Use separate intake details for the work the customer describes." },
    ],
    faq: { question: "Can automation provide electrical safety advice?", answer: "No. Safety or technical questions should be reviewed by a qualified person." },
    pageLead: servicePageLeads,
  },
  {
    slug: "cleaning",
    name: "Cleaning",
    primaryKeyword: "cleaning business services",
    hubHeadline: "Organize cleaning enquiries around the space and service.",
    hubDescription: "Cleaning requests often depend on the premises, service type, frequency, and access. These pages help capture those details so a business can review the request and decide the next step.",
    seoDescription: "Find services for cleaning businesses, from enquiry handling and CRM workflows to advertising and follow-up.",
    buyerMoment: "A cleaning enquiry may concern a one-time visit, recurring service, or a particular type of property.",
    workflow: "premises type, service frequency, approximate scope, and access requirements",
    exampleStart: "Cleaning service enquiry",
    keyDetails: "property type, requested service, frequency, and access",
    feature: { title: "Scope details", benefit: "Capture the property and requested cleaning cadence before estimating work." },
    problems: [
      { today: "“A request says ‘cleaning’ but not what kind of space.”", after: "Ask for the premises type and service details the business needs." },
      { today: "“Recurring and one-time work are handled in the same way.”", after: "Separate the requested frequency and route it to the right review." },
    ],
    faq: { question: "Can an automated quote price a cleaning job?", answer: "No price should be generated without the business's approved scope and pricing rules." },
    pageLead: servicePageLeads,
  },
  {
    slug: "garage-door",
    name: "Garage door",
    primaryKeyword: "garage door business services",
    hubHeadline: "Give garage-door enquiries a useful first route.",
    hubDescription: "Garage-door requests may involve repairs, installation, maintenance, or a question about a specific door. The service options below focus on gathering relevant context and routing the request rather than diagnosing equipment remotely.",
    seoDescription: "Explore garage-door business services for request intake, CRM workflows, advertising, and customer follow-up.",
    buyerMoment: "A homeowner or property manager may contact the business about a door that needs service or replacement.",
    workflow: "the reported door issue, property access, requested service, and a technician's review",
    exampleStart: "Garage-door request",
    keyDetails: "reported door behavior, property location, access, and requested service",
    feature: { title: "Issue intake", benefit: "Capture what the customer reports without presenting it as a remote diagnosis." },
    problems: [
      { today: "“A caller says the door will not open but gives no other detail.”", after: "Collect the reported behavior and property information for follow-up." },
      { today: "“New installation and repair requests are routed together.”", after: "Record the requested service type before assigning the next step." },
    ],
    faq: { question: "Can automation diagnose a garage-door fault?", answer: "No diagnosis is implied. Record the reported behavior and route technical questions to the business." },
    pageLead: servicePageLeads,
  },
  {
    slug: "med-spa",
    name: "Med spa",
    primaryKeyword: "med spa business services",
    hubHeadline: "Organize med spa enquiries without replacing a person.",
    hubDescription: "Med spa enquiries may concern services, appointment availability, preparation, or a question that needs professional review. These pages keep information and handoffs within the business's approved boundaries.",
    seoDescription: "Review med spa services for enquiry handling, appointment requests, CRM processes, and marketing.",
    buyerMoment: "A prospective client may ask about a treatment, appointment, or whether a service is appropriate for them.",
    workflow: "the requested service, appointment preference, approved information, and a professional handoff",
    exampleStart: "Med spa enquiry",
    keyDetails: "service of interest, preferred appointment, and questions for the team",
    feature: { title: "Careful handoff", benefit: "Route suitability, safety, and treatment questions to an appropriate professional." },
    problems: [
      { today: "“A treatment question arrives outside the team's availability.”", after: "Share only approved service information and route suitability questions to staff." },
      { today: "“Appointment requests omit the service the visitor wants.”", after: "Collect the service of interest and preferred next step for review." },
    ],
    faq: { question: "Can an AI agent recommend a treatment?", answer: "No. Treatment suitability and clinical questions should be handled by an appropriately qualified professional." },
    pageLead: servicePageLeads,
  },
  {
    slug: "dental",
    name: "Dental",
    primaryKeyword: "dental practice business services",
    hubHeadline: "Make dental enquiries easier to direct and review.",
    hubDescription: "Dental practices receive appointment, service, billing, and patient questions that may need different owners. The pages below focus on clear intake and routing, not clinical advice or unsupported practice-system integrations.",
    seoDescription: "Explore dental practice services for enquiry routing, appointment requests, CRM workflows, and marketing.",
    buyerMoment: "A caller or visitor may be seeking an appointment, asking about a service, or needing help with an existing visit.",
    workflow: "the reason for contact, appointment need, existing-patient context, and practice-approved handoff",
    exampleStart: "Dental practice enquiry",
    keyDetails: "appointment request, reason for contact, and preferred follow-up",
    feature: { title: "Practice routing", benefit: "Separate scheduling and general enquiries from clinical questions that need staff." },
    problems: [
      { today: "“Appointment calls arrive while the front desk is occupied.”", after: "Capture the request and route it through the practice's approved process." },
      { today: "“A patient question could be clinical or administrative.”", after: "Use a clear handoff for anything that should not receive an automated answer." },
    ],
    faq: { question: "Can automation answer patient-specific clinical questions?", answer: "No. Patient-specific or clinical questions should be directed to the dental team." },
    pageLead: servicePageLeads,
  },
  {
    slug: "real-estate",
    name: "Real estate",
    primaryKeyword: "real estate business services",
    hubHeadline: "Route real estate enquiries by property and intent.",
    hubDescription: "Real estate conversations can begin with a listing, buyer question, seller request, or property-management need. These pages help capture the context and route the enquiry to the appropriate person.",
    seoDescription: "Find real estate services for enquiry handling, CRM workflows, advertising, and consistent prospect follow-up.",
    buyerMoment: "A prospect may ask about a property, request help buying or selling, or follow up on a listing.",
    workflow: "property or market interest, buyer or seller intent, timing, and agent follow-up",
    exampleStart: "Property enquiry",
    keyDetails: "property or area of interest, buyer/seller intent, and preferred contact",
    feature: { title: "Intent capture", benefit: "Distinguish listing questions, buyer needs, seller requests, and other enquiries." },
    problems: [
      { today: "“A listing enquiry arrives without a clear property reference.”", after: "Capture the listing or area and the prospect's question." },
      { today: "“Buyer and seller leads enter the same follow-up path.”", after: "Record the prospect's intent before assigning an agent or next step." },
    ],
    faq: { question: "Can an agent provide property or legal advice automatically?", answer: "No. The system should share only approved listing information and hand off decisions to the real estate professional." },
    pageLead: servicePageLeads,
  },
  {
    slug: "law-firm",
    name: "Law firm",
    primaryKeyword: "law firm business services",
    hubHeadline: "Handle law firm enquiries with deliberate intake boundaries.",
    hubDescription: "A law firm may need to distinguish a new matter enquiry from an existing-client question, a scheduling request, or a sensitive issue. These pages support intake and routing without offering legal advice or implying an attorney-client relationship.",
    seoDescription: "Explore law firm services for enquiry routing, CRM organization, marketing, and follow-up with clear review boundaries.",
    buyerMoment: "A prospective client may be seeking representation, asking about a matter, or trying to reach the firm.",
    workflow: "matter category, conflict-screening process, contact details, and attorney review",
    exampleStart: "Law firm enquiry",
    keyDetails: "general matter category, contact details, and a secure human handoff",
    feature: { title: "Intake boundaries", benefit: "Collect only approved preliminary details and leave legal assessment to the firm." },
    problems: [
      { today: "“A new matter request arrives while staff are occupied.”", after: "Capture a limited intake summary and route it for firm review." },
      { today: "“A question may involve sensitive or privileged information.”", after: "Avoid collecting unnecessary details and direct the person to the firm's process." },
    ],
    faq: { question: "Can an automated system give legal advice or screen for representation?", answer: "No legal advice or representation decision is implied; the firm must define and supervise any intake process." },
    pageLead: servicePageLeads,
  },
  {
    slug: "gym",
    name: "Gym",
    primaryKeyword: "gym business services",
    hubHeadline: "Connect gym enquiries to the right membership conversation.",
    hubDescription: "A gym may receive questions about membership, classes, facilities, schedules, or getting started. These pages help organize the enquiry and direct visitors to information the business has approved.",
    seoDescription: "Review gym services for membership enquiries, CRM workflows, advertising, and customer communication.",
    buyerMoment: "A prospective member may compare membership options or ask how to visit, join, or attend a class.",
    workflow: "membership interest, class or facility question, preferred visit, and staff follow-up",
    exampleStart: "Gym membership enquiry",
    keyDetails: "membership interest, class or facility, and preferred next step",
    feature: { title: "Membership context", benefit: "Separate membership, class, and facility questions for a relevant response." },
    problems: [
      { today: "“A prospective member asks about a class but gets a generic reply.”", after: "Route the question using the class or facility information approved by the gym." },
      { today: "“A trial or visit request lacks a preferred time.”", after: "Collect a preference and send it to the correct booking process." },
    ],
    faq: { question: "Can the system promise membership availability or class space?", answer: "Availability must come from a current, supported source; otherwise the request should be confirmed by staff." },
    pageLead: servicePageLeads,
  },
  {
    slug: "accounting",
    name: "Accounting",
    primaryKeyword: "accounting firm business services",
    hubHeadline: "Route accounting enquiries by service and reporting need.",
    hubDescription: "Accounting firms may receive questions about bookkeeping, tax preparation, reporting, or an existing engagement. These pages help organize requests while keeping advice and sensitive financial decisions with the firm.",
    seoDescription: "Explore accounting firm services for enquiry intake, CRM processes, marketing, and client follow-up.",
    buyerMoment: "A business owner may be comparing accounting help or trying to clarify an existing service request.",
    workflow: "service category, business context, relevant period, and accountant review",
    exampleStart: "Accounting service enquiry",
    keyDetails: "service requested, business type, reporting period, and follow-up need",
    feature: { title: "Service classification", benefit: "Distinguish bookkeeping, tax, reporting, and existing-client requests." },
    problems: [
      { today: "“A request says ‘tax help’ but does not explain the need.”", after: "Collect a general service category and route details securely to the firm." },
      { today: "“A new-business enquiry and an existing-client issue share one inbox.”", after: "Separate prospect and client requests before assigning an owner." },
    ],
    faq: { question: "Can automation answer tax or accounting questions?", answer: "No individualized financial or tax advice is implied; those questions should go to the accounting professional." },
    pageLead: servicePageLeads,
  },
  {
    slug: "insurance",
    name: "Insurance",
    primaryKeyword: "insurance outreach services",
    hubHeadline: "Route insurance enquiries without making coverage promises.",
    hubDescription: "Insurance conversations may involve a quote request, policy question, renewal, or claim-related contact. These pages focus on gathering basic intent and routing it to a licensed or authorized person.",
    seoDescription: "Explore insurance outreach and enquiry workflows with clear boundaries for policy and coverage questions.",
    buyerMoment: "A prospect or policyholder may ask about coverage, a quote, a renewal, or an existing policy.",
    workflow: "general request type, policy or quote context, contact details, and authorized review",
    exampleStart: "Insurance enquiry",
    keyDetails: "quote, policy, renewal, or claim-related intent and a safe handoff",
    feature: { title: "Coverage boundaries", benefit: "Keep coverage explanations and policy decisions with an authorized professional." },
    problems: [
      { today: "“A coverage question arrives without an authorized person available.”", after: "Capture a limited request and route it for qualified review." },
      { today: "“A quote enquiry is mixed with an existing-policy issue.”", after: "Separate the general request type before assigning follow-up." },
    ],
    faq: { question: "Can an AI agent explain coverage or recommend a policy?", answer: "No coverage determination or insurance recommendation is implied; those decisions must remain with an appropriately authorized professional." },
    pageLead: servicePageLeads,
  },
  {
    slug: "solar",
    name: "Solar",
    primaryKeyword: "solar prospecting services",
    hubHeadline: "Organize solar enquiries around the property and project.",
    hubDescription: "Solar enquiries can depend on property details, project goals, existing equipment, and a site review. These pages help capture a request without promising eligibility, savings, or installation outcomes.",
    seoDescription: "Review solar prospecting and enquiry workflows that collect project context without promising savings or eligibility.",
    buyerMoment: "A property owner may be exploring solar, asking about an existing system, or seeking a project assessment.",
    workflow: "property context, project interest, existing system details, and qualified review",
    exampleStart: "Solar project enquiry",
    keyDetails: "property type, project interest, existing equipment, and preferred follow-up",
    feature: { title: "Project context", benefit: "Collect basic property and project details for a qualified assessment." },
    problems: [
      { today: "“A homeowner asks whether solar will work for the property.”", after: "Capture the request and route it for an assessment rather than promising eligibility." },
      { today: "“An existing-system question goes to the new-sales queue.”", after: "Separate project enquiries from service or system questions." },
    ],
    faq: { question: "Can the system promise energy savings or project eligibility?", answer: "No. Savings and suitability depend on property and project assessment and must not be promised by an automated workflow." },
    pageLead: servicePageLeads,
  },
  {
    slug: "agencies",
    name: "Agencies",
    primaryKeyword: "agency prospecting services",
    hubHeadline: "Connect agency prospecting to a defined client offer.",
    hubDescription: "Agencies may use prospecting, reactivation, and follow-up to develop client opportunities. These pages focus on offer fit, appropriate data use, and a clear owner for responses.",
    seoDescription: "Explore agency outreach and reactivation services built around a defined client offer and responsible follow-up.",
    buyerMoment: "An agency owner may be seeking qualified conversations beyond referrals or trying to restart a quiet prospect pipeline.",
    workflow: "agency offer, target client profile, relevant outreach, and owner-managed response",
    exampleStart: "Agency prospect",
    keyDetails: "agency service fit, target role, contact source, and response owner",
    feature: { title: "Offer alignment", benefit: "Connect the message to a specific agency capability and intended client." },
    problems: [
      { today: "“Prospects hear a broad list of services instead of a clear offer.”", after: "Focus outreach on one relevant client problem and service." },
      { today: "“The team cannot tell which conversations need a follow-up.”", after: "Define response statuses and an owner for each prospect path." },
    ],
    faq: { question: "Can an agency use these pages to promise client acquisition results?", answer: "No. Outreach activity does not guarantee replies, meetings, or client wins." },
    pageLead: servicePageLeads,
  },
];

export const industryRegistry = profiles.filter(
  (profile) => !["insurance", "solar", "agencies"].includes(profile.slug),
);

export function getIndustryProfile(slug: string): IndustryRegistryItem | undefined {
  return profiles.find((profile) => profile.slug === slug);
}

export function getIndustryServicePageContent(
  service: ServiceCatalogItem,
  industry: IndustryRegistryItem,
): ServicePageContent | undefined {
  const serviceContent = getServicePageContent(service.url);
  const lead = industry.pageLead[service.slug];
  const title = servicePageTitles[service.slug];
  const description = servicePageDescriptions[service.slug];
  if (!serviceContent || !lead || !title || !description) return undefined;

  return {
    ...serviceContent,
    primaryKeyword: `${industry.name} ${serviceContent.primaryKeyword}`,
    seoTitle: `${industry.name} ${title}`,
    metaDescription: `For ${industry.name} businesses, ${description}. Confirm system support and project scope before starting.`,
    headline: `${industry.name}: ${lead}`,
    introduction: `${industry.buyerMoment} This page connects ${service.name.toLowerCase()} with ${industry.workflow}; confirm system support and exact scope before work begins.`,
    example: `${industry.exampleStart} → ${industry.keyDetails} → agreed ${service.name.toLowerCase()} next step`,
    problemPairs: [
      ...industry.problems,
      ...serviceContent.problemPairs.slice(0, 2),
    ],
    features: [
      industry.feature,
      ...serviceContent.features.slice(0, 3),
    ],
    steps: [
      {
        ...serviceContent.steps[0],
        description: `${serviceContent.steps[0].description} Include ${industry.keyDetails} in the review.`,
      },
      ...serviceContent.steps.slice(1),
    ],
    faqs: [
      ...serviceContent.faqs.slice(0, 3),
      industry.faq,
    ],
    ctaDescription: `${serviceContent.ctaDescription} For this industry, consider ${industry.workflow}.`,
  };
}

export function getIndustryHubCardDescription(
  service: ServiceCatalogItem,
  industry: IndustryRegistryItem,
): string {
  const activity = servicePageDescriptions[service.slug];
  if (!activity) return `${service.name} for ${industry.name}: ${industry.feature.benefit}`;

  return `${industry.name} ${service.name}: ${activity} around ${industry.keyDetails}; ${industry.workflow}.`;
}

export function getIndustryHubMetadata(industry: IndustryRegistryItem) {
  return {
    primaryKeyword: industry.primaryKeyword,
    title: `${industry.name} Business Services`,
    description: industry.seoDescription,
    headline: industry.hubHeadline,
  };
}
