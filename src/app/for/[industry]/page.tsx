import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getIndustryHubCardDescription,
  getIndustryHubMetadata,
  industryRegistry,
} from "@/content/industries/industries";
import { industryCombinations } from "@/content/industries/combinations";
import { serviceCatalog } from "@/content/services/catalog";
import { BentoCard } from "@/components/BentoCard";
import { InquiryButton } from "@/components/InquiryButton";
import { ServiceIcon } from "@/components/ServiceIcon";
import { ServiceDisclosure } from "@/components/ServiceDisclosure";

type Params = { industry: string };

export function generateStaticParams() {
  return industryRegistry.map((industry) => ({ industry: industry.slug }));
}

export default async function IndustryHub({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const industry = industryRegistry.find((item) => item.slug === resolved.industry);
  if (!industry) notFound();

  const services = serviceCatalog.filter((service, index) => {
    const firstServiceWithSlug = serviceCatalog.findIndex(
      (item) => item.slug === service.slug,
    );
    return (
      index === firstServiceWithSlug &&
      (industryCombinations[service.slug] ?? []).includes(industry.slug)
    );
  });

  return (
    <article>
      <section className="section-space">
        <div className="site-container">
          <p className="eyebrow">
            Solvevare for {industry.name}
          </p>
          <h1 className="editorial-heading mt-7 max-w-5xl wrap-break-word text-[clamp(36px,7vw,88px)]">
            {industry.hubHeadline}
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-[#555555]">
            {industry.hubDescription}
          </p>
          <InquiryButton className="primary-button mt-5" message={`I’d like to discuss services for ${industry.name}.`}>
            Discuss your needs
          </InquiryButton>
          <div className="mt-8 rounded-2xl border border-black/10 bg-white/70 p-5 md:p-6">
            <h2 className="text-xl font-medium">At a glance</h2>
            <p className="mt-3 text-[#3a3a3c]">{industry.buyerMoment}</p>
            <ol className="mt-5 grid list-decimal gap-4 pl-5 text-sm md:grid-cols-3 md:gap-8">
              <li>
                <strong className="font-semibold">Review the workflow</strong>
                <p className="mt-1 text-[#3a3a3c]">We’ll look at {industry.workflow}.</p>
              </li>
              <li>
                <strong className="font-semibold">Choose a service</strong>
                <p className="mt-1 text-[#3a3a3c]">
                  <a className="underline underline-offset-4" href="#industry-services">Explore services for {industry.name}</a> and identify which parts of the workflow need support.
                </p>
              </li>
              <li>
                <strong className="font-semibold">Review scope and pricing</strong>
                <p className="mt-1 text-[#3a3a3c]">See what’s included and how to request a quote on the service page.</p>
              </li>
            </ol>
          </div>
        </div>
      </section>
      <section id="industry-services" className="section-space section-rule scroll-mt-28">
        <div className="site-container grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <BentoCard key={service.url} className="p-0">
              <div className="relative h-full">
                <Link href={`/${service.group}/${service.slug}/for/${industry.slug}/`} className="block h-full rounded-2xl p-5 pr-[72px] focus-visible:outline-2 focus-visible:-outline-offset-4">
                  <strong className="flex items-center gap-2 font-medium">
                    {service.name}
                    <ServiceIcon name="arrowRight" size={15} className="shrink-0" />
                  </strong>
                  <span className="mt-2 block text-sm text-[#6e6e73]">
                    {getIndustryHubCardDescription(service, industry)}
                  </span>
                </Link>
                <InquiryButton
                  className="industry-card-inquiry"
                  message={`I’m interested in – ${service.name} for ${industry.name}`}
                  aria-label={`Ask about ${service.name} for ${industry.name}`}
                  title={`Ask about ${service.name}`}
                >
                  <ServiceIcon name="messagesSquare" size={18} />
                </InquiryButton>
              </div>
            </BentoCard>
          ))}
        </div>
      </section>
      <section className="section-space section-rule">
        <div className="site-container">
          <h2 className="editorial-heading text-[clamp(30px,4vw,46px)]">Is this right for your business?</h2>
          <p className="mt-4 max-w-2xl text-[#3a3a3c]">{industry.buyerMoment}</p>
          <div className="mt-5">
            <ServiceDisclosure title={industry.faq.question}>
              <p className="max-w-prose text-[#3a3a3c]">{industry.faq.answer}</p>
            </ServiceDisclosure>
          </div>
          <InquiryButton className="primary-button mt-5" message={`I’d like a recommendation for my ${industry.name} business.`}>
            Ask for a recommendation
          </InquiryButton>
        </div>
      </section>
    </article>
  );
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const resolved = await params;
  const industry = industryRegistry.find((item) => item.slug === resolved.industry);
  if (!industry) return {};
  const { title, description } = getIndustryHubMetadata(industry);
  return {
    title,
    description,
    alternates: { canonical: `/for/${industry.slug}/` },
  };
}
