import Link from "next/link";
import { getIndustryServicePageContent } from "@/content/industries/industries";
import type { IndustryRegistryItem } from "@/content/industries/industries";
import type { LocationState } from "@/content/locations/locations";
import { serviceCatalog } from "@/content/services/catalog";
import { getServicePageContent } from "@/content/services/pages";
import type { ServiceCatalogItem } from "@/content/services/catalog";
import { RevealText } from "@/components/RevealText";
import { BentoCard } from "@/components/BentoCard";
import { InquiryButton } from "@/components/InquiryButton";
import { ServicePricing } from "@/components/ServicePricing";
import { ServiceDisclosure } from "@/components/ServiceDisclosure";
import { getServiceOffer } from "@/content/services/offers";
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
  const audience = industry?.name ?? locationName;
  const subject = audience ? service.name + " for " + audience : service.name;
  const contactMessage = "I would like to discuss " + subject + ".";
  const offer = getServiceOffer(service.url);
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
      <section className="relative overflow-hidden border-b border-black/[0.06] px-6 pb-12 pt-28 md:pb-16 md:pt-36">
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
              <RevealText as="h1" className="editorial-heading text-[clamp(39px,7vw,88px)]">
                {headline}
              </RevealText>
              <p className="mt-6 max-w-2xl text-lg text-[#3a3a3c]">{introduction}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <InquiryButton className="primary-button" message={contactMessage}>
                  Discuss this service
                </InquiryButton>
                <a className="secondary-button" href="https://calendly.com/solvevare">
                  Book a 20-minute call
                </a>
              </div>
            </div>
            <BentoCard className="p-3">
              <img
                src={serviceImagePath}
                alt={"Conceptual illustration for " + service.name}
                className="aspect-[4/3] w-full object-contain"
              />
            </BentoCard>
          </div>
          <div className="mt-8 rounded-2xl border border-black/10 bg-white/65 p-5 md:mt-10 md:p-6">
            <h2 className="text-xl font-medium">At a glance</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="font-semibold">What it solves</dt>
                <dd className="mt-1 text-[#3a3a3c]">{content.problemPairs[0]?.today}</dd>
              </div>
              <div>
                <dt className="font-semibold"><a href="#service-details" className="underline underline-offset-4">What’s included</a></dt>
                <dd className="mt-1 text-[#3a3a3c]">{content.features.slice(0, 3).map(({ title }) => title).join(", ")}</dd>
              </div>
              <div>
                <dt className="font-semibold"><a href="#process" className="underline underline-offset-4">How it works</a></dt>
                <dd className="mt-1 text-[#3a3a3c]">{content.steps.map(({ title }) => title).join(" → ")}</dd>
              </div>
              <div>
                <dt className="font-semibold"><a href="#pricing" className="underline underline-offset-4">{offer.mode === "quote" ? "Get a quote" : "Pricing"}</a></dt>
                <dd className="mt-1 text-[#3a3a3c]">{offer.mode === "quote" ? "Based on your requirements and project scope." : "See package scope and billing terms."}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section id="process" className="agentic-dark overflow-x-clip py-12 md:py-16 scroll-mt-28">
        <div className="site-container">
          <h2 className="editorial-heading text-[clamp(34px,5vw,56px)]">A practical way to start</h2>
          <ol className={"service-process-steps mt-7 grid gap-4 sm:grid-cols-2 " + (content.steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
            {content.steps.map(({ title, description }, index) => (
              <li key={title} className="service-process-step flex min-w-0 items-start gap-3 rounded-2xl border border-white/15 bg-white/[0.04] p-5 md:p-6">
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/20 text-sm text-white/80">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg font-medium leading-snug">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-white/75">{description}</p>
                </div>
              </li>
            ))}
          </ol>
          <InquiryButton className="secondary-button mt-5" message={contactMessage}>
            Talk through your project
          </InquiryButton>
        </div>
      </section>

      <section id="service-details" className="section-space section-rule scroll-mt-28">
        <div className="site-container service-disclosure-layout">
          <div className="service-disclosure-heading">
            <h2 className="editorial-heading text-[clamp(34px,4.3vw,54px)]">Is this right for your business?</h2>
            <p className="mt-4 max-w-md border-l-2 border-black/20 pl-4 text-[#3a3a3c]">{content.example}</p>
          </div>
          <div className="min-w-0">
            <div className="grid gap-3">
              <ServiceDisclosure title="Common situations">
                <dl className="grid gap-3 sm:grid-cols-2">
                  {content.problemPairs.map(({ today, after }) => (
                    <div key={today} className="rounded-xl bg-[#f5f4f0] p-4">
                      <dt className="text-[#515157]">{today}</dt>
                      <dd className="mt-2 font-medium">{after}</dd>
                    </div>
                  ))}
                </dl>
              </ServiceDisclosure>
              <ServiceDisclosure title="What the work can involve">
                <p className="mb-3 text-[#3a3a3c]">Confirm requirements, access, and supported capabilities before agreeing a project scope.</p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {content.features.map(({ title, benefit }, index) => (
                    <li key={title} className="flex items-start gap-3 rounded-xl bg-[#f5f4f0] p-4">
                      <ServiceIcon name={getFeatureIconName(service.url, index)} size={19} className="mt-0.5 shrink-0" />
                      <div>
                        <h3 className="font-medium">{title}</h3>
                        <p className="mt-1 text-sm text-[#3a3a3c]">{benefit}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </ServiceDisclosure>
            </div>
            <InquiryButton className="secondary-button mt-5 gap-2" message={contactMessage}>
              Ask about my situation
              <ServiceIcon name="arrowRight" size={16} />
            </InquiryButton>
          </div>
        </div>
      </section>

      <ServicePricing offer={offer} subject={subject} />

      <section className="section-space section-rule">
        <div className="site-container service-disclosure-layout">
          <h2 className="service-disclosure-heading editorial-heading text-[clamp(34px,4.3vw,54px)]">Questions to resolve</h2>
          <div className="min-w-0">
            <div className="grid gap-3">
              {content.faqs.map(({ question, answer }) => (
                <ServiceDisclosure key={question} title={question}>
                  <p className="max-w-prose text-[#3a3a3c]">{answer}</p>
                </ServiceDisclosure>
              ))}
            </div>
            <InquiryButton className="secondary-button mt-5 gap-2" message={contactMessage}>
              Ask another question
              <ServiceIcon name="arrowRight" size={16} />
            </InquiryButton>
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
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-black/[0.06] px-6 py-16 md:py-24">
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
            <InquiryButton className="primary-button" message={contactMessage}>
              Discuss this service
            </InquiryButton>
            <a className="secondary-button" href="https://calendly.com/solvevare">
              Book a 20-minute call
            </a>
          </div>
        </div>
      </section>
    </article>
  );
}
