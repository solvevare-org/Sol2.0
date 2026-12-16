import Link from "next/link";
import type { Metadata } from "next";
import { serviceCatalog } from "@/content/services/catalog";
import { industryRegistry } from "@/content/industries/industries";
import { HomepageActions } from "@/components/HomepageActions";
import { RevealText } from "@/components/RevealText";
import { SolvevareIntro } from "@/components/SolvevareIntro";
import { HomepageServiceChoice } from "@/components/HomepageServiceChoice";

export const metadata: Metadata = {
  title: "Solvevare Business Systems, AI, Marketing & Software",
  description: "Build connected GoHighLevel, AI, marketing, software, sales, and cloud systems around how your business receives enquiries and serves customers.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Solvevare Business Systems",
    description: "Connected GoHighLevel, AI, marketing, software, sales, and cloud services built around real business operations.",
    type: "website",
    url: "https://solvevare.com/",
    siteName: "Solvevare",
  },
  twitter: {
    card: "summary",
    title: "Solvevare Business Systems",
    description: "Connected GoHighLevel, AI, marketing, software, sales, and cloud services for growing businesses.",
  },
};

const serviceGroups = [
  {
    number: "01",
    title: "GoHighLevel",
    description: "Set up, migrate, automate, and support the CRM around how your business operates.",
  },
  {
    number: "02",
    title: "AI agents",
    description: "Build call handling, follow-up, chat, booking, and reporting workflows.",
  },
  {
    number: "03",
    title: "Marketing",
    description: "Improve advertising, search, reviews, email, and customer reactivation.",
  },
  {
    number: "04",
    title: "Software",
    description: "Build websites, CRMs, applications, integrations, and stores around work your tools do not cover.",
  },
  {
    number: "05",
    title: "Go-to-market",
    description: "Define the offer, market, pricing, sales motion, and prospect data for a repeatable launch.",
  },
  {
    number: "06",
    title: "Cloud",
    description: "Set up hosting, AWS, migrations, backups, and security for reliable applications and websites.",
  },
];

const systemCapabilities = [
  {
    title: "CRM and automation",
    description: "Keep follow-up, appointments, and account data moving between the tools your team already uses.",
    icon: "settings",
  },
  {
    title: "AI and marketing",
    description: "Answer enquiries, reactivate leads, and improve how customers find and contact the business.",
    icon: "bot",
  },
  {
    title: "Software and cloud",
    description: "Build focused applications and reliable infrastructure around the work that needs custom support.",
    icon: "cloud",
  },
] as const;

const workSteps = [
  ["01", "Understand", "Map the current process, calls, leads, tools, and the result the business needs."],
  ["02", "Plan", "Define the scope, integrations, responsibilities, timeline, and next deliverable."],
  ["03", "Build", "Configure and implement the agreed systems with testing and practical documentation."],
  ["04", "Refine", "Review real use, resolve edge cases, and hand over the working process."],
] as const;

export default function Home() {
  return (
    <>
      <SolvevareIntro />

      <section className="relative h-screen min-h-[680px] overflow-hidden bg-[#f5f4f0]">
        <video
          aria-hidden="true"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster="/images/arc.png"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
          tabIndex={-1}
        >
          <source src="/videos/solvevare-hero.mp4" type="video/mp4" />
        </video>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_72%_32%,rgba(255,255,255,0.24),transparent_38%),linear-gradient(145deg,rgba(239,238,233,0.2),rgba(245,244,240,0.25)_62%,rgba(238,237,232,0.2))]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[4%] top-[8%] z-[2] aspect-square w-[min(68vw,820px)] rounded-full border border-black/[0.055] bg-[radial-gradient(circle_at_48%_44%,rgba(255,255,255,0.3),rgba(245,244,240,0.08)_55%,transparent_72%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[10%] top-[14%] z-[2] aspect-square w-[min(54vw,650px)] rounded-full border border-black/[0.045]"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10"
          style={{
            height: "65%",
            background: "linear-gradient(to top, #F5F4F0 0%, #F5F4F0 18%, rgba(245,244,240,0.85) 35%, rgba(245,244,240,0.5) 55%, rgba(245,244,240,0.15) 75%, transparent 100%)",
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[20%] backdrop-blur-[12px] [mask-image:linear-gradient(to_top,black,transparent)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[38%] backdrop-blur-[6px] [mask-image:linear-gradient(to_top,black,transparent)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[55%] backdrop-blur-[2px] [mask-image:linear-gradient(to_top,black,transparent)]" />

        <div className="absolute inset-x-0 bottom-0 z-30 mx-auto flex max-w-[1152px] px-6 pb-12 md:px-12 md:pb-12 lg:px-0">
          <div className="home-hero-copy max-w-3xl">
            <h1
              className="text-[clamp(52px,8vw,96px)] font-light leading-[1.0] tracking-[-0.04em]"
              style={{ fontFamily: '"IBM Plex Sans", sans-serif' }}
            >
              Your business<br />systems, working<br />together.
            </h1>
            <p className="mt-8 max-w-xl text-base leading-relaxed text-black/55">
              Solvevare brings GoHighLevel, AI agents, marketing, software, and cloud work into one practical system.
            </p>
            <div className="mt-8"><HomepageActions /></div>
          </div>
        </div>
      </section>

      <section className="home-service-picker">
        <div className="home-service-picker-inner">
          <div className="home-service-picker-intro">
            <RevealText as="h2">What can Solvevare help with?</RevealText>
            <p>Choose an area to explore, or tell us what you’re trying to improve.</p>
          </div>

          <div id="services" className="home-service-categories">
            {serviceGroups.map((group) => {
              const services = serviceCatalog.filter((service) => service.group === group.title.toLowerCase().replaceAll(" ", "-"));
              return (
                <section key={group.title} className="home-service-category" aria-labelledby={`home-category-${group.number}`}>
                  <h3 id={`home-category-${group.number}`}>{group.title}</h3>
                  <p>{group.description}</p>
                  <div className="home-service-options">
                    {services.map((service) => (
                      <HomepageServiceChoice key={service.url} service={service} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          <div className="home-service-picker-other">
            <p>Don’t see what you need?</p>
            <HomepageActions variant="somethingElse" />
          </div>
        </div>
      </section>

      <section id="about" className="home-about">
        <div className="home-about-inner">
          <span className="home-about-mark" aria-hidden="true">SV</span>
          <h2>What is Solvevare?</h2>
          <p className="home-about-intro">
            Solvevare brings GoHighLevel, AI agents, marketing, software, go-to-market services, and cloud work together around how a business operates.
          </p>

          <div className="home-about-grid">
            <section className="home-about-card">
              <h3>What we do</h3>
              <div className="home-about-capabilities">
                {systemCapabilities.map(({ title, description }) => (
                  <div key={title}>
                    <h4>{title}</h4>
                    <p>{description}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="home-about-card">
              <h3 id="industries-heading">Industries</h3>
              <p className="home-about-card-lead">Explore service pages organized around these industries.</p>
              <div className="home-about-industries">
                {industryRegistry.map((industry) => (
                  <Link key={industry.slug} href={`/for/${industry.slug}/`}>
                    {industry.name}
                  </Link>
                ))}
              </div>
            </section>

            <section className="home-about-card">
              <h3 id="services-heading">How we work</h3>
              <ol className="home-about-steps" id="process">
                {workSteps.map(([number, title, description]) => (
                  <li key={number}>
                    <span>{number}</span>
                    <div>
                      <h4>{title}</h4>
                      <p>{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <div className="home-about-cta">
            <div>
              <h3>Tell us what is getting in the way.</h3>
              <p>Choose a service or describe the problem. We will help identify the right next step.</p>
            </div>
            <HomepageActions />
          </div>
        </div>
      </section>
    </>
  );
}
