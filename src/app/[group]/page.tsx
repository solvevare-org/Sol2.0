import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { serviceCatalog } from "@/content/services/catalog";
import { RevealText } from "@/components/RevealText";
import { BentoCard } from "@/components/BentoCard";

type Params = { group: string };

const groupNames: Record<string, string> = {
  gohighlevel: "GoHighLevel",
  "ai-agents": "AI agents",
  marketing: "Marketing",
  software: "Software and websites",
  "go-to-market": "Go-to-market",
  cloud: "Cloud and hosting",
};

const groupContent: Record<
  string,
  { description: string; audience: string; problems: string[]; faqs: Array<{ q: string; a: string }> }
> = {
  gohighlevel: {
    description:
      "Solvevare configures GoHighLevel around the sales and follow-up process of the business. Work includes account setup, CRM migration, workflow automation, funnels, texting registration, and ongoing account support.",
    audience: "For owners and operators using GoHighLevel or moving from another CRM.",
    problems: [
      "The account is paid for but not fully built.",
      "Follow-up depends on people remembering.",
      "Existing workflows break or were configured without a clear process.",
    ],
    faqs: [
      { q: "Do I need an existing GoHighLevel account?", a: "An existing account may already be in scope, but the right starting point depends on what is already built and what the business needs." },
      { q: "Can an existing setup be repaired?", a: "Yes. The scope can begin with an audit or repair plan for workflows, integrations, forms, messaging, and account structure." },
    ],
  },
  "ai-agents": {
    description:
      "Solvevare builds AI-supported call handling, follow-up, chat, appointment, and reporting workflows around an agreed process. The configured systems collect information, route requests, and hand off work where a person is required.",
    audience: "For teams that handle frequent enquiries, missed calls, messages, or repetitive follow-up.",
    problems: [
      "Calls or messages arrive when the team cannot respond.",
      "Leads wait too long before a person follows up.",
      "Booking, qualification, and reporting depend on manual work.",
    ],
    faqs: [
      { q: "Can an AI agent book appointments?", a: "It can offer or record appointments when a supported calendar and the approved booking rules are included in the configuration." },
      { q: "What happens outside the agent's approved knowledge?", a: "The project should define a fallback, such as collecting callback details or routing the request to an approved person or queue." },
    ],
  },
  marketing: {
    description:
      "Solvevare plans and implements marketing systems for paid ads, search, reputation, email, SMS, prospecting, and customer database reactivation. The work starts from the lead source and the result the business needs.",
    audience: "For businesses that need more consistent enquiries or a clearer way to manage marketing channels.",
    problems: [
      "Ad spend or lead volume is rising without a clear response.",
      "Prospects cannot find or evaluate the business.",
      "Past enquiries, customers, or reviews are not managed consistently.",
    ],
    faqs: [
      { q: "Does Solvevare manage every marketing channel?", a: "Scope depends on the services offered and the systems available to Solvevare. Unconfirmed channels or capabilities remain outside the agreed plan." },
      { q: "Where should we begin?", a: "The right starting point depends on the current lead source, tracking, sales process, and specific buyer problem." },
    ],
  },
  software: {
    description:
      "Solvevare builds websites, custom CRMs, applications, online stores, integrations, and white-label fulfillment systems where standard tools do not fully match the business process.",
    audience: "For companies with manual workarounds, disconnected systems, or a process that needs purpose-built software.",
    problems: [
      "A standard tool does not cover the required process.",
      "Important data has to be entered in multiple places.",
      "A website or application is slow, outdated, or difficult to maintain.",
    ],
    faqs: [
      { q: "Can Solvevare integrate existing tools?", a: "Possible integrations depend on available APIs, permissions, and the agreed project scope." },
      { q: "Do I own the software and account access?", a: "Ownership and account terms should be confirmed in the project scope and contract before implementation." },
    ],
  },
  "go-to-market": {
    description:
      "Solvevare helps businesses define a market, offer, pricing, sales plan, and prospecting data before they start spending time or budget on a broad launch.",
    audience: "For founders and sales leaders entering a market or trying to create a more predictable sales motion.",
    problems: [
      "There is no clear offer or dependable sales process.",
      "Prospects do not understand the price or value.",
      "Sales depends on referrals or a small number of active accounts.",
    ],
    faqs: [
      { q: "Is a sales plan included with every project?", a: "Sales planning is available for the relevant go-to-market scope. It should be confirmed before work begins." },
      { q: "Does Solvevare provide qualified sales leads?", a: "Lead-list and prospect-data scope must be defined by market, criteria, data source, and approved use." },
    ],
  },
  cloud: {
    description:
      "Solvevare sets up and maintains AWS, hosting, server migrations, backups, and security work for businesses with a live application or website.",
    audience: "For technical owners and operators responsible for uptime, hosting cost, migrations, or data protection.",
    problems: [
      "A site or application is slow or unavailable.",
      "Hosting costs or contracts no longer fit the operation.",
      "Backups and security controls have not been tested.",
    ],
    faqs: [
      { q: "Can a hosting provider move the existing application?", a: "A migration requires access, application requirements, dependencies, and a confirmed rollback plan." },
      { q: "Does Solvevare guarantee uptime?", a: "No uptime or support guarantee is assumed. Target uptime and support terms must be confirmed in the project scope." },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(groupNames).map((group) => ({ group }));
}

export default async function GroupHub({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const name = groupNames[resolved.group];
  if (!name) notFound();
  const services = serviceCatalog.filter((service) => service.group === resolved.group);

  return (
    <article>
      <section className="relative overflow-hidden border-b border-black/[0.06] px-6 pb-24 pt-36 md:pb-32 md:pt-40">
        <img
          src="/images/arc.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_72%] opacity-45"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#f5f4f0]/10 via-[#f5f4f0]/55 to-[#f5f4f0]" />
        <div className="site-container relative z-10">
        <p className="eyebrow">Solvevare services</p>
        <RevealText as="h1" className="editorial-heading mt-7 text-[clamp(52px,7vw,88px)]">
          {name} services
        </RevealText>
        <p className="mt-6 max-w-2xl text-lg text-[#555555]">
          {groupContent[resolved.group].description}
        </p>
        <p className="mt-4 max-w-2xl text-sm font-medium text-black/55">
          {groupContent[resolved.group].audience}
        </p>
        </div>
      </section>
      <section className="section-space border-t border-black/[0.06]">
        <div className="site-container">
          <p className="eyebrow">Common starting points</p>
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {groupContent[resolved.group].problems.map((problem, index) => (
              <div key={problem} className="agentic-bento min-h-[180px] p-6">
                <p className="font-mono text-[10px] tracking-widest text-black/25">{String(index + 1).padStart(2, "0")}</p>
                <p className="mt-12 text-lg font-light leading-relaxed">{problem}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section-space border-t border-black/[0.06]">
        <div className="site-container">
          <p className="eyebrow">Available services</p>
          <h2 className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">
            Choose the specific service
          </h2>
        <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <BentoCard key={service.url} className="p-5">
              <Link href={service.url} className="block">
                <strong className="font-medium">{service.name}</strong>
                <span className="mt-2 block text-sm text-[#6e6e73]">
                  {service.problemLabel}
                </span>
              </Link>
            </BentoCard>
          ))}
        </div>
      </div>
    </section>
      <section className="section-space border-t border-black/[0.06]">
        <div className="site-container">
          <p className="eyebrow">Questions</p>
          <h2 className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">Questions</h2>
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {groupContent[resolved.group].faqs.map((faq) => (
              <div key={faq.q} className="agentic-bento p-6">
                <h3 className="font-medium">{faq.q}</h3>
                <p className="mt-3 text-sm leading-relaxed text-black/55">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const resolved = await params;
  const name = groupNames[resolved.group];
  if (!name) return {};
  const descriptions: Record<string, string> = {
    gohighlevel: "Explore GoHighLevel setup, workflows, migrations, fixes, funnels, texting approval, SaaS mode, and support.",
    "ai-agents": "Explore AI receptionist, caller, chatbot, SMS, workflow, follow-up, reporting, and appointment services.",
    marketing: "Explore paid ads, SEO, tracking, email, SMS, reviews, outreach, and database reactivation services.",
    software: "Explore custom CRM, software, website, ecommerce, mobile app, integration, and white-label services.",
    "go-to-market": "Explore market research, offer and pricing, sales planning, and lead-list services.",
    cloud: "Explore AWS setup, hosting, server migration, backup, and security services.",
  };
  return {
    title: `${name} Services`,
    description: descriptions[resolved.group],
    alternates: { canonical: `/${resolved.group}/` },
    openGraph: {
      title: `${name} Services | Solvevare`,
      description: descriptions[resolved.group],
      type: "website",
      url: `https://solvevare.com/${resolved.group}/`,
      siteName: "Solvevare",
    },
    twitter: {
      card: "summary",
      title: `${name} Services | Solvevare`,
      description: descriptions[resolved.group],
    },
  };
}
