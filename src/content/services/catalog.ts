export type ServiceCatalogItem = {
  slug: string;
  group:
    | "gohighlevel"
    | "ai-agents"
    | "marketing"
    | "software"
    | "go-to-market"
    | "cloud";
  name: string;
  url: string;
  problemLabel: string;
  price: string | null;
};

const knownProblemLabels: Record<string, string> = {
  "/ai-agents/receptionist/": "My phone rings and nobody answers",
  "/ai-agents/missed-call-text-back/": "Leads go cold before we call back",
  "/ai-agents/appointment-booking/": "People book then don't show up",
  "/ai-agents/caller/": "My team has leads but not enough time to call",
  "/ai-agents/chatbot/": "People visit my website and leave without asking",
  "/ai-agents/sms-whatsapp/": "Customer messages wait unanswered overnight",
  "/ai-agents/workflows/": "My team keeps doing the same admin work",
  "/ai-agents/lead-follow-up/": "Leads wait too long before anyone follows up",
  "/ai-agents/reports/": "My business numbers are scattered across tools",
  "/gohighlevel/setup/": "I'm paying for GoHighLevel and it's half built",
  "/gohighlevel/workflows/": "Follow-ups depend on someone remembering",
  "/gohighlevel/migration/": "Our old CRM is getting in the way",
  "/gohighlevel/funnels/": "Our forms and pages do not turn visits into leads",
  "/gohighlevel/support/": "Every small CRM change turns into a wait",
  "/gohighlevel/saas-mode/": "I want to sell software under our own brand",
  "/gohighlevel/a2p-10dlc/": "My texts stopped getting delivered",
  "/gohighlevel/fix/": "Someone built my CRM and now it's broken",
  "/marketing/meta-ads/": "My ads cost more every month",
  "/marketing/meta-tracking/": "Meta reports leads that our CRM cannot find",
  "/marketing/google-ads/": "Competitors show up above us in search",
  "/marketing/seo/": "Nobody finds us on Google",
  "/marketing/email/": "We have a list but rarely stay in touch",
  "/marketing/sms/": "We need a promotion out quickly",
  "/marketing/reviews/": "Competitors have far more reviews than we do",
  "/marketing/cold-email/": "Our pipeline goes quiet when referrals slow",
  "/marketing/google-business-profile/": "Competitors appear before us on local search",
  "/go-to-market/lead-lists/": "We have no one to call",
  "/marketing/database-reactivation/": "Hundreds of old leads nobody followed up",
  "/software/custom-crm/": "Our process has outgrown the CRM",
  "/software/custom-software/": "No standard tool handles the way we work",
  "/software/website/": "Our website makes the business look outdated",
  "/software/online-store/": "We want to sell online, but our store is not ready",
  "/software/mobile-app/": "Our customers or staff need an app",
  "/software/integrations/": "Our tools don't talk to each other",
  "/cloud/hosting/": "Our site is slow and goes down",
  "/cloud/aws/": "Our application needs a proper AWS setup",
  "/cloud/migration/": "Moving hosts could disrupt the business",
  "/cloud/backups-security/": "We have no tested backup plan",
  "/go-to-market/market-research/": "We are entering a market without enough data",
  "/go-to-market/offer-pricing/": "Prospects hesitate at our price",
  "/go-to-market/sales-plan/": "Revenue is too dependent on referrals",
  "/software/white-label/": "I sold more than I can build",
};

const serviceCatalogSeed: Array<Omit<ServiceCatalogItem, "problemLabel">> = [
  { slug: "setup", group: "gohighlevel", name: "GoHighLevel setup", url: "/gohighlevel/setup/", price: "$2,000–4,000 one time" },
  { slug: "workflows", group: "gohighlevel", name: "Workflows and automation", url: "/gohighlevel/workflows/", price: null },
  { slug: "fix", group: "gohighlevel", name: "Fix my GoHighLevel", url: "/gohighlevel/fix/", price: "$400–750 audit" },
  { slug: "migration", group: "gohighlevel", name: "Move to GoHighLevel", url: "/gohighlevel/migration/", price: "$1,500–3,500" },
  { slug: "a2p-10dlc", group: "gohighlevel", name: "Texting approval (A2P 10DLC)", url: "/gohighlevel/a2p-10dlc/", price: "$400–750" },
  { slug: "funnels", group: "gohighlevel", name: "Funnels and forms", url: "/gohighlevel/funnels/", price: null },
  { slug: "support", group: "gohighlevel", name: "Monthly GoHighLevel support", url: "/gohighlevel/support/", price: "$1,000–2,000 a month" },
  { slug: "saas-mode", group: "gohighlevel", name: "SaaS mode setup", url: "/gohighlevel/saas-mode/", price: null },
  { slug: "receptionist", group: "ai-agents", name: "AI receptionist", url: "/ai-agents/receptionist/", price: null },
  { slug: "caller", group: "ai-agents", name: "AI caller", url: "/ai-agents/caller/", price: null },
  { slug: "chatbot", group: "ai-agents", name: "Website chatbot", url: "/ai-agents/chatbot/", price: null },
  { slug: "sms-whatsapp", group: "ai-agents", name: "SMS and WhatsApp agent", url: "/ai-agents/sms-whatsapp/", price: null },
  { slug: "workflows", group: "ai-agents", name: "AI workflows", url: "/ai-agents/workflows/", price: null },
  { slug: "lead-follow-up", group: "ai-agents", name: "Lead follow-up", url: "/ai-agents/lead-follow-up/", price: "$450–600 speed-to-lead" },
  { slug: "reports", group: "ai-agents", name: "Data and reports", url: "/ai-agents/reports/", price: null },
  { slug: "missed-call-text-back", group: "ai-agents", name: "Missed call text back", url: "/ai-agents/missed-call-text-back/", price: null },
  { slug: "appointment-booking", group: "ai-agents", name: "Appointment booking", url: "/ai-agents/appointment-booking/", price: null },
  { slug: "meta-ads", group: "marketing", name: "Meta ads", url: "/marketing/meta-ads/", price: null },
  { slug: "meta-tracking", group: "marketing", name: "Pixel and Conversions API", url: "/marketing/meta-tracking/", price: "$900–1,500 setup" },
  { slug: "google-ads", group: "marketing", name: "Google Ads", url: "/marketing/google-ads/", price: null },
  { slug: "seo", group: "marketing", name: "SEO", url: "/marketing/seo/", price: null },
  { slug: "email", group: "marketing", name: "Email marketing", url: "/marketing/email/", price: null },
  { slug: "sms", group: "marketing", name: "SMS marketing", url: "/marketing/sms/", price: null },
  { slug: "reviews", group: "marketing", name: "Google reviews and reputation", url: "/marketing/reviews/", price: null },
  { slug: "cold-email", group: "marketing", name: "Cold email outreach", url: "/marketing/cold-email/", price: null },
  { slug: "database-reactivation", group: "marketing", name: "Database reactivation", url: "/marketing/database-reactivation/", price: null },
  { slug: "google-business-profile", group: "marketing", name: "Google Business Profile", url: "/marketing/google-business-profile/", price: null },
  { slug: "custom-crm", group: "software", name: "Custom CRM", url: "/software/custom-crm/", price: null },
  { slug: "custom-software", group: "software", name: "Custom software", url: "/software/custom-software/", price: null },
  { slug: "website", group: "software", name: "Website", url: "/software/website/", price: null },
  { slug: "online-store", group: "software", name: "Online store", url: "/software/online-store/", price: null },
  { slug: "mobile-app", group: "software", name: "Mobile app", url: "/software/mobile-app/", price: null },
  { slug: "integrations", group: "software", name: "Integrations and APIs", url: "/software/integrations/", price: null },
  { slug: "white-label", group: "software", name: "White-label for agencies", url: "/software/white-label/", price: null },
  { slug: "market-research", group: "go-to-market", name: "Market research", url: "/go-to-market/market-research/", price: null },
  { slug: "offer-pricing", group: "go-to-market", name: "Offer and pricing", url: "/go-to-market/offer-pricing/", price: null },
  { slug: "sales-plan", group: "go-to-market", name: "90-day sales plan", url: "/go-to-market/sales-plan/", price: null },
  { slug: "lead-lists", group: "go-to-market", name: "Lead lists and prospect data", url: "/go-to-market/lead-lists/", price: null },
  { slug: "aws", group: "cloud", name: "AWS setup", url: "/cloud/aws/", price: null },
  { slug: "hosting", group: "cloud", name: "Hosting and servers", url: "/cloud/hosting/", price: null },
  { slug: "migration", group: "cloud", name: "Server migration", url: "/cloud/migration/", price: null },
  { slug: "backups-security", group: "cloud", name: "Backups and security", url: "/cloud/backups-security/", price: null },
];

export const serviceCatalog: ServiceCatalogItem[] = serviceCatalogSeed.map(
  (service): ServiceCatalogItem => ({
    ...service,
    problemLabel: knownProblemLabels[service.url] ?? service.name,
  }),
);
