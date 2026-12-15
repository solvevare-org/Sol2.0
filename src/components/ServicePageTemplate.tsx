"use client";

import Link from "next/link";
import { getIndustryServicePageContent } from "@/content/industries/industries";
import type { IndustryRegistryItem } from "@/content/industries/industries";
import type { LocationState } from "@/content/locations/locations";
import { serviceCatalog } from "@/content/services/catalog";
import { getServicePageContent } from "@/content/services/pages";
import type { ServiceCatalogItem } from "@/content/services/catalog";
import { RevealText } from "@/components/RevealText";
import { BentoCard } from "@/components/BentoCard";
import {
  getFeatureIconName,
  getServiceIconName,
  getServiceImagePath,
  ServiceIcon,
} from "@/components/ServiceIcon";

type Props = {
  service: ServiceCatalogItem;
  industry?: IndustryRegistryItem;
  locationState?: LocationState;
  locationCity?: { slug: string; name: string };
  noindex?: boolean;
};

export function ServicePageTemplate({ service, industry, locationState, locationCity }: Props) {
  const locationName = locationCity?.name ?? locationState?.name;
  const baseContent = getServicePageContent(service.url);
  const content = industry
    ? getIndustryServicePageContent(service, industry)
    : baseContent;

  if (!content) {
    throw new Error(`Missing service page content for ${service.url}.`);
  }

  const headline = locationName
    ? `${service.name} information for ${locationName}`
    : content.headline;
  const introduction = locationName
    ? `This page provides general information about ${service.name.toLowerCase()}. Contact Solvevare to confirm availability and project scope for ${locationName}.`
    : content.introduction;
  const relatedServices = content.relatedUrls
    .map((url) => serviceCatalog.find((item) => item.url === url))
    .filter((item): item is ServiceCatalogItem => Boolean(item));
  const contactMessage = locationName
    ? `I would like to discuss ${service.name} for ${locationName}.`
    : `I would like to discuss ${service.name}.`;
  const serviceImagePath = getServiceImagePath(service.url);

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Service",
            name: service.name,
            provider: {
              "@type": "Organization",
              name: "Solvevare LLC",
              url: "https://solvevare.com/",
            },
          }),
        }}
      />
      <section className="relative overflow-hidden border-b border-black/[0.06] px-6 pb-24 pt-36 md:pb-32 md:pt-40">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_35%,rgba(255,255,255,0.95),transparent_32%),linear-gradient(145deg,#f7f6f2,#f5f4f0_70%,#efeee9)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#f5f4f0] to-transparent" />
        <div className="site-container relative z-10">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-[#6e6e73]">
            Home / {service.group} / {service.name}
            {industry ? ` / ${industry.name}` : ""}
            {locationName ? ` / ${locationName}` : ""}
          </nav>
          <div className="grid items-end gap-8 md:grid-cols-[3fr_2fr]">
            <div>
              <p className="eyebrow mb-5">
                {industry
                  ? `${industry.name} ${service.name}`
                  : locationName
                    ? `${locationName} ${service.name}`
                    : service.name}
              </p>
              <RevealText as="h1" className="editorial-heading text-[clamp(52px,7vw,88px)]">
                {headline}
              </RevealText>
              <p className="mt-6 max-w-2xl text-lg text-[#3a3a3c]">{introduction}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("solvevare-chat-open", {
                        detail: contactMessage,
                      }),
                    )
                  }
                >
                  Discuss this service
                </button>
                <a className="secondary-button" href="https://calendly.com/solvevare">
                  Book a 20-minute call
                </a>
              </div>
            </div>
            <BentoCard className="relative min-h-[320px] overflow-hidden p-0 md:min-h-[380px]">
              <img
                src={serviceImagePath}
                alt={`Conceptual illustration for ${service.name}`}
                className="absolute inset-0 h-full w-full object-contain p-2"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#f5f4f0] via-[#f5f4f0]/95 to-transparent px-6 pb-6 pt-16">
                <p className="eyebrow">Illustrative service concept</p>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-black/55">
                  {content.example}
                </p>
              </div>
            </BentoCard>
          </div>
        </div>
      </section>

      <section className="section-space section-rule">
        <div className="site-container">
          <p className="eyebrow">The problem</p>
          <RevealText as="h2" className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">
            Where the process gets stuck
          </RevealText>
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {content.problemPairs.map(({ today, after }, index) => (
              <div key={today} className="agentic-bento min-h-[180px] p-6">
                <div className="flex items-center justify-between text-sm text-black/40">
                  <div className="flex items-center gap-2">
                    <span className="service-card-icon flex h-7 w-7 items-center justify-center rounded-full">
                      <ServiceIcon name="circleAlert" size={15} />
                    </span>
                    Today
                  </div>
                  <span className="service-card-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-3 text-[#6e6e73]">“{today}”</p>
                <div className="my-5 h-px bg-black/[0.07]" />
                <div className="flex items-start gap-3">
                  <ServiceIcon name="arrowRight" size={17} className="mt-0.5 shrink-0 text-black/55" />
                  <p className="text-sm font-semibold">{after}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-space section-rule">
        <div className="site-container">
          <p className="eyebrow">Service scope</p>
          <RevealText as="h2" className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">
            What the work can involve
          </RevealText>
          <p className="mt-3 max-w-3xl text-[#3a3a3c]">
            The items below describe possible work for this service. Confirm requirements, access, and supported capabilities before agreeing a project scope.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {content.features.map(({ title, benefit }, index) => (
              <BentoCard key={title} className="p-5">
                <div className="mb-5 flex items-center justify-between">
                  <div className="service-card-icon flex h-10 w-10 items-center justify-center rounded-xl text-black/75">
                    <ServiceIcon name={getFeatureIconName(service.url, index)} size={19} />
                  </div>
                  <span className="service-card-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-[#3a3a3c]">{benefit}</p>
              </BentoCard>
            ))}
          </div>
        </div>
      </section>

      <section className="agentic-dark section-space">
        <div className="site-container">
          <p className="eyebrow border-white/20 bg-white/5 text-white/70">The process</p>
          <RevealText as="h2" className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">
            A practical way to start
          </RevealText>
          <div
            className={`mt-10 grid gap-3 ${
              content.steps.length === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3"
            }`}
          >
            {content.steps.map(({ title, description }, index) => (
              <div
                key={title}
                className="relative min-h-[260px] rounded-2xl border border-white/10 bg-white/[0.03] p-7"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] font-mono text-[10px] tracking-widest text-white/55">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div className="absolute inset-x-7 bottom-7">
                  <h3 className="text-xl font-light">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/60">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {service.price && (
        <section id="pricing" className="section-space section-rule">
          <div className="site-container">
            <p className="eyebrow">Published pricing</p>
            <RevealText as="h2" className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">
              Pricing
            </RevealText>
            <div className="mt-10 grid gap-3 md:grid-cols-12">
              <div className="rounded-2xl bg-[#111111] p-8 text-white md:col-span-8">
                <p className="font-mono text-[10px] tracking-widest text-white/50">{service.name}</p>
                <p className="mt-6 text-3xl font-light">{service.price}</p>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#cfcfcf]">
                  Confirm the exact scope and any project-specific requirements before proceeding.
                </p>
              </div>
              <div className="rounded-2xl border border-black/[0.07] bg-white/70 p-8 md:col-span-4">
                <p className="font-mono text-[10px] tracking-widest text-black/45">Next step</p>
                <p className="mt-6 text-lg font-light">Discuss how the service fits your current setup.</p>
                <button
                  type="button"
                  className="primary-button mt-8 w-full"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("solvevare-chat-open", {
                        detail: contactMessage,
                      }),
                    )
                  }
                >
                  Discuss this service
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="section-space section-rule">
        <div className="site-container">
          <p className="eyebrow">Questions</p>
          <RevealText as="h2" className="editorial-heading mt-5 text-[clamp(38px,5vw,64px)]">
            Questions to resolve
          </RevealText>
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {content.faqs.map(({ question, answer }) => (
              <BentoCard key={question} className="p-5">
                <h3 className="font-semibold">{question}</h3>
                <p className="mt-2 text-[#3a3a3c]">{answer}</p>
              </BentoCard>
            ))}
          </div>
          {relatedServices.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-sm font-medium text-[#6e6e73]">Related services</p>
              <div className="flex flex-wrap gap-2">
                {relatedServices.map((related) => (
                  <BentoCard
                    key={related.url}
                    className="w-full p-4 sm:w-auto"
                  >
                    <Link
                      className="flex h-full min-w-[220px] items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                      href={related.url}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-white/60 text-black/70">
                        <ServiceIcon name={getServiceIconName(related.url)} size={17} />
                      </span>
                      <span className="text-sm">{related.name}</span>
                      <ServiceIcon name="arrowRight" size={16} className="ml-auto text-black/40" />
                    </Link>
                  </BentoCard>
                ))}
              </div>
            </div>
          )}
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
        <div className="site-container relative z-10">
          <RevealText as="h2" className="editorial-heading max-w-4xl text-[clamp(38px,5vw,64px)]">
            {content.ctaHeadline}
          </RevealText>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-black/55">
            {content.ctaDescription}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              className="primary-button bg-white text-[#111111]"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("solvevare-chat-open", {
                    detail: contactMessage,
                  }),
                )
              }
            >
              Discuss this service
            </button>
            <a className="secondary-button" href="https://calendly.com/solvevare">
              Book a 20-minute call
            </a>
          </div>
        </div>
      </section>
    </article>
  );
}
