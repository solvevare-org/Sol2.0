import type { Metadata } from "next";
import Link from "next/link";
import { serviceCatalog } from "@/content/services/catalog";
import { getServicePageContent } from "@/content/services/pages";
import { RevealText } from "@/components/RevealText";
import { BentoCard } from "@/components/BentoCard";
import { ServiceIcon, getGroupIconName, getServiceIconName } from "@/components/ServiceIcon";
import { ServicesCategoryNav } from "@/components/ServicesCategoryNav";

export const metadata: Metadata = {
  title: "Services",
  description: "Explore 42 Solvevare services across GoHighLevel, AI, marketing, software, go-to-market, and cloud systems.",
  alternates: { canonical: "/services/" },
  openGraph: {
    title: "Solvevare Services",
    description: "Find the Solvevare service that addresses your business systems, sales, marketing, software, or infrastructure problem.",
    type: "website",
    url: "https://solvevare.com/services/",
    siteName: "Solvevare",
  },
  twitter: {
    card: "summary",
    title: "Solvevare Services",
    description: "Browse 42 services for GoHighLevel, AI, marketing, software, sales, and cloud operations.",
  },
};

const groupNames: Record<string, string> = {
  gohighlevel: "GoHighLevel",
  "ai-agents": "AI agents",
  marketing: "Marketing",
  software: "Software",
  "go-to-market": "Go-to-market",
  cloud: "Cloud",
};

const groupDescriptions: Record<string, string> = {
  gohighlevel:
    "Set up, repair, automate, migrate, and support the GoHighLevel account around the way your team sells and follows up.",
  "ai-agents":
    "Handle calls, conversations, follow-up, scheduling, and repetitive workflow steps with AI configured for your process.",
  marketing:
    "Improve paid media, organic search, reputation, email, SMS, prospecting, and database reactivation.",
  software:
    "Build websites, applications, CRMs, integrations, and fulfilment systems that off-the-shelf tools do not cover.",
  "go-to-market":
    "Define the market, offer, pricing, sales motion, and prospect data needed to create a repeatable sales effort.",
  cloud:
    "Set up, migrate, secure, and maintain the hosting and infrastructure that websites and applications depend on.",
};

const workSteps = [
  {
    number: "01",
    title: "Clarify the need",
    description: "Start with the business task, customer interaction, or system issue that needs attention.",
  },
  {
    number: "02",
    title: "Map the moving parts",
    description: "Identify the tools, information, decisions, and handoffs that shape the work today.",
  },
  {
    number: "03",
    title: "Agree the scope",
    description: "Confirm what belongs in the work, what needs review, and what should happen next.",
  },
];

const connectedCapabilities = [
  { label: "Acquire", icon: "megaphone" },
  { label: "Connect", icon: "headset" },
  { label: "Operate", icon: "workflow" },
] as const;

export default function ServicesPage() {
  return (
    <article>
      <section className="relative isolate overflow-hidden border-b border-black/[0.06] pb-20 pt-24 md:pb-28 md:pt-28">
        <img
          src="/images/arc.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-[center_72%] opacity-35 md:w-[70%] md:opacity-50"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f5f4f0] via-[#f5f4f0]/90 to-[#f5f4f0]/30 md:via-[#f5f4f0]/75 md:to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#f5f4f0] via-transparent to-[#f5f4f0]/20" />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%]"
          style={{ backdropFilter: "blur(10px)", maskImage: "linear-gradient(to top, black, transparent)" }}
        />
        <div className="site-container relative z-10 grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-3xl">
            <p className="eyebrow">Our capabilities</p>
            <RevealText
              as="h1"
              className="editorial-heading mt-7 text-[clamp(40px,6.6vw,84px)]"
            >
              The systems behind better business operations.
            </RevealText>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-black/60 md:mt-6 md:text-lg">
              Explore the services we use to connect customer acquisition, communication, automation, software, and infrastructure into practical business systems.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 md:mt-8">
              <Link href="/contact/" className="primary-button">Talk to us</Link>
              <Link href="#gohighlevel" className="secondary-button">Explore capabilities</Link>
            </div>
          </div>
          <BentoCard className="hidden min-h-[330px] p-7 lg:flex lg:flex-col lg:justify-between">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Connected capabilities</span>
              <span className="font-mono text-[10px] tracking-[0.18em] text-black/30">SOLVEVARE</span>
            </div>
            <div className="relative my-8 flex items-center justify-between gap-2">
              <div className="absolute left-[12%] right-[12%] top-1/2 h-px bg-black/10" />
              {connectedCapabilities.map(({ label, icon }) => (
                <div key={label} className="relative flex flex-col items-center gap-3">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-black/10 bg-[#f5f4f0]/90 shadow-sm">
                    <ServiceIcon name={icon} size={22} />
                  </span>
                  <span className="text-xs text-black/55">{label}</span>
                </div>
              ))}
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-black/50">
              Explore the capabilities that support how a business attracts, serves, and works with customers.
            </p>
          </BentoCard>
        </div>
      </section>

      <ServicesCategoryNav />

      {Object.entries(groupNames).map(([group, name]) => {
        const services = serviceCatalog.filter((service) => service.group === group);
        return (
          <section id={group} key={group} className="section-space scroll-mt-36 border-t border-black/[0.06]">
            <div className="site-container">
              <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <div className="max-w-3xl">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-black/10 bg-white/60 text-black/70">
                    <ServiceIcon name={getGroupIconName(group)} size={21} />
                  </div>
                  <p className="eyebrow">{name}</p>
                  <h2 className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">{name}</h2>
                  <p className="mt-5 max-w-2xl text-base leading-relaxed text-black/55">
                    {groupDescriptions[group]}
                  </p>
                </div>
                <Link href={`/${group}/`} className="secondary-button self-start md:mb-1 md:self-auto">
                  Explore {name}
                  <ServiceIcon name="arrowRight" size={16} className="ml-2" />
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
                {services.map((service, index) => {
                  const feature = getServicePageContent(service.url)?.features[0];
                  if (!feature) {
                    throw new Error(`Missing service card description for ${service.url}.`);
                  }
                  const layout =
                    index === 0
                      ? "lg:col-span-7 lg:row-span-2 lg:min-h-[450px]"
                      : index === 1 || index === 2
                        ? "lg:col-span-5 lg:min-h-[218px]"
                        : "lg:col-span-4 lg:min-h-[230px]";

                  return (
                    <BentoCard
                      key={service.url}
                      className={`col-span-1 min-h-[218px] p-6 md:col-span-1 md:p-7 ${layout}`}
                      delay={index * 35}
                    >
                      <Link
                        href={service.url}
                        className="flex h-full min-h-[170px] flex-col rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black lg:min-h-0"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-black/10 bg-white/65 text-black/75 transition-transform duration-300 group-hover:-translate-y-0.5">
                            <ServiceIcon name={getServiceIconName(service.url)} size={20} />
                          </span>
                          <span className="font-mono text-[10px] tracking-[0.16em] text-black/30">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <span className="mt-auto pt-8 text-xl font-light tracking-tight md:text-2xl">
                          {service.name}
                        </span>
                        <span className="mt-2 max-w-xl text-sm leading-relaxed text-black/50">
                          {feature.benefit}
                        </span>
                        <span className="mt-5 flex items-center gap-2 text-xs font-medium text-black/55 transition-colors group-hover:text-black">
                          Explore service
                          <ServiceIcon name="arrowRight" size={15} />
                        </span>
                      </Link>
                    </BentoCard>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}

      <section className="agentic-dark section-space">
        <div className="site-container">
          <p className="eyebrow">How we work</p>
          <RevealText as="h2" className="editorial-heading mt-5 max-w-3xl text-[clamp(38px,5vw,64px)]">
            Start with the work, then shape the system.
          </RevealText>
          <div className="mt-10 grid gap-3 md:grid-cols-3">
            {workSteps.map(({ number, title, description }) => (
              <div key={number} className="min-h-[230px] rounded-2xl border border-white/10 bg-white/[0.03] p-7">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 font-mono text-[10px] tracking-widest text-white/55">
                  {number}
                </span>
                <div className="mt-12">
                  <h3 className="text-xl font-light">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/55">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-black/[0.06] py-24 md:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-full w-full bg-cover bg-bottom opacity-80"
          style={{ backgroundImage: "url('/images/footer.png')" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#f5f4f0] via-[#f5f4f0]/80 to-transparent" />
        <div className="site-container relative z-10">
          <p className="eyebrow">Next step</p>
          <RevealText as="h2" className="editorial-heading mt-5 max-w-4xl text-[clamp(38px,5vw,64px)]">
            Start with the part of your system that needs attention.
          </RevealText>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-black/55">
            Share what is happening today and what you need the process, tool, or customer interaction to support.
          </p>
          <Link href="/contact/" className="primary-button mt-8">Talk to us</Link>
        </div>
      </section>
    </article>
  );
}
