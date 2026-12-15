import Link from "next/link";
import type { Metadata } from "next";
import { serviceCatalog } from "@/content/services/catalog";
import { industryRegistry } from "@/content/industries/industries";
import { HomepageActions } from "@/components/HomepageActions";
import { BentoCard } from "@/components/BentoCard";
import { RevealText } from "@/components/RevealText";
import { SolvevareIntro } from "@/components/SolvevareIntro";
import { ServiceIcon } from "@/components/ServiceIcon";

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

const connectedSystemNodes = [
  ["Customer records", "usersRound"],
  ["Automation", "workflow"],
  ["Conversations", "messagesSquare"],
  ["Infrastructure", "cloud"],
] as const;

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
          <div className="max-w-3xl">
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

      <section
        id="services-heading"
        className="relative overflow-hidden border-t border-black/[0.06] py-20 md:py-24"
      >
        <div className="site-container">
          <div className="mb-10">
            <p className="eyebrow">What we build</p>
            <RevealText
              as="h2"
              className="mt-5 text-[clamp(38px,5vw,64px)] font-light leading-[1.05] tracking-[-0.04em]"
            >
              Systems built around<br />how your business operates.
            </RevealText>
          </div>

          <div className="grid grid-cols-12 gap-3">
            <BentoCard className="relative col-span-12 flex min-h-[250px] flex-col justify-between gap-8 overflow-hidden p-6 sm:p-8 lg:flex-row lg:items-center">
              <div className="relative z-10 max-w-xl">
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white/60 font-mono text-xs">
                  01
                </div>
                <h3 className="text-xl font-light">Connected business systems</h3>
                <p className="mt-3 text-sm leading-relaxed text-black/45">
                  CRM, automation, marketing, software, and infrastructure connected around a single operation.
                </p>
              </div>
              <div
                aria-hidden="true"
                className="relative grid w-full max-w-[480px] grid-cols-2 gap-3 self-center lg:w-[44%]"
              >
                <span className="absolute left-1/4 right-1/4 top-1/2 z-0 h-px bg-black/10" />
                <span className="absolute bottom-1/4 left-1/2 top-1/4 z-0 w-px bg-black/10" />
                {connectedSystemNodes.map(([label, icon]) => (
                  <div
                    key={label}
                    className="relative z-10 flex min-h-[72px] items-center gap-3 rounded-xl border border-black/[0.08] bg-[#f7f6f2]/90 px-3 py-3 backdrop-blur-sm sm:px-4"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/[0.08] bg-white/70">
                      <ServiceIcon name={icon} size={18} />
                    </span>
                    <span className="text-xs leading-snug text-black/65 sm:text-sm">{label}</span>
                  </div>
                ))}
              </div>
            </BentoCard>

            {systemCapabilities.map(({ title, description, icon }, index) => (
              <BentoCard
                key={title}
                className="col-span-12 min-h-[210px] p-6 sm:p-8 md:col-span-4"
                delay={120 + index * 40}
              >
                <div className="mb-6 flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-widest text-black/25">0{index + 2}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white/50 text-black/70">
                    <ServiceIcon name={icon} size={19} />
                  </span>
                </div>
                <h3 className="text-lg font-light">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-black/45">{description}</p>
              </BentoCard>
            ))}
          </div>
        </div>
      </section>

      <section className="section-space border-t border-black/[0.06]">
        <div className="site-container">
          <div className="mb-16 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Service areas</p>
              <RevealText
                as="h2"
                className="mt-5 text-[clamp(38px,5vw,64px)] font-light leading-[1.05] tracking-[-0.04em]"
              >
                Choose the work<br />that needs to improve.
              </RevealText>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {serviceGroups.map((group, index) => (
              <BentoCard
                key={group.title}
                className="min-h-[220px] p-8 md:col-span-4"
                delay={index * 80}
              >
                <span className="font-mono text-[11px] tracking-widest text-black/25">{group.number}</span>
                <h3 className="mt-12 text-2xl font-light">{group.title}</h3>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-black/45">{group.description}</p>
              </BentoCard>
            ))}
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {serviceCatalog.map((service) => (
              <BentoCard key={service.url} className="min-h-32 p-5">
                <Link href={service.url} className="block h-full">
                  <span className="block text-lg font-medium">{service.problemLabel}</span>
                  <span className="mt-2 block text-sm text-black/45">{service.name}</span>
                </Link>
              </BentoCard>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <HomepageActions variant="somethingElse" />
            <Link href="/services/" className="text-sm font-medium underline underline-offset-4">View all services</Link>
          </div>
        </div>
      </section>

      <section className="section-space border-t border-black/[0.06]">
        <div className="site-container">
          <div className="mb-16">
            <p className="eyebrow">How it starts</p>
            <RevealText
              as="h2"
              className="mt-5 text-[clamp(38px,5vw,64px)] font-light leading-[1.05] tracking-[-0.04em]"
            >
              From the real problem<br />to a working plan.
            </RevealText>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            {[
              ["01", "Understand", "Map the current process, calls, leads, tools, and the result the business needs."],
              ["02", "Plan", "Define the scope, integrations, responsibilities, timeline, and next deliverable."],
              ["03", "Build", "Configure and implement the agreed systems with testing and practical documentation."],
              ["04", "Refine", "Review real use, resolve edge cases, and hand over the working process."],
            ].map(([number, title, description], index) => (
              <BentoCard key={title} className="relative min-h-[320px] p-7" delay={index * 80}>
                <span className="font-mono text-[11px] tracking-widest text-black/20">{number}</span>
                <div className="absolute inset-x-7 bottom-7">
                  <h3 className="mb-3 text-2xl font-light">{title}</h3>
                  <p className="text-sm leading-relaxed text-black/45">{description}</p>
                </div>
              </BentoCard>
            ))}
          </div>
        </div>
      </section>

      <section id="industries-heading" className="section-space border-t border-black/[0.06]">
        <div className="site-container">
          <p className="eyebrow">Built around your industry</p>
          <RevealText
            as="h2"
            className="mt-5 text-[clamp(38px,5vw,64px)] font-light leading-[1.05] tracking-[-0.04em]"
          >
            I run a…
          </RevealText>
          <div className="mt-8 flex flex-wrap gap-2">
            {industryRegistry.map((industry) => (
              <Link
                key={industry.slug}
                href={`/for/${industry.slug}/`}
                className="rounded-full border border-black/[0.12] bg-white/50 px-4 py-2.5 text-sm font-medium transition hover:border-black/25 hover:bg-white"
              >
                {industry.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-black/[0.06] px-6 py-32">
        <img
          src="/images/footer.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-full w-full select-none object-cover object-bottom"
          style={{ opacity: 0.85 }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            maskImage: "linear-gradient(to top, transparent 0%, black 55%)",
            backdropFilter: "blur(18px)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "linear-gradient(to top, rgb(245,244,240) 0%, rgba(245,244,240,0.92) 18%, rgba(245,244,240,0.55) 35%, transparent 55%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <RevealText
            as="h2"
            className="mb-6 text-[clamp(38px,5vw,64px)] font-light leading-[1.05] tracking-[-0.04em]"
          >
            Tell us what is getting in the way.
          </RevealText>
          <p className="mb-10 text-sm leading-relaxed text-black/45">
            Choose a service or describe the problem. We will help identify the right next step.
          </p>
          <HomepageActions />
        </div>
      </section>
    </>
  );
}
