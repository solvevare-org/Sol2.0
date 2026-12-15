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
import { RevealText } from "@/components/RevealText";
import { BentoCard } from "@/components/BentoCard";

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
          <RevealText as="h1" className="editorial-heading mt-7 max-w-5xl text-[clamp(52px,7vw,88px)]">
            {industry.hubHeadline}
          </RevealText>
          <p className="mt-6 max-w-2xl text-lg text-[#555555]">
            {industry.hubDescription}
          </p>
        </div>
      </section>
      <section className="section-space section-rule">
        <div className="site-container grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <BentoCard key={service.url} className="p-5">
              <Link href={`/${service.group}/${service.slug}/for/${industry.slug}/`} className="block">
                <strong className="font-medium">{service.name}</strong>
                <span className="mt-2 block text-sm text-[#6e6e73]">
                  {getIndustryHubCardDescription(service, industry)}
                </span>
              </Link>
            </BentoCard>
          ))}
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
