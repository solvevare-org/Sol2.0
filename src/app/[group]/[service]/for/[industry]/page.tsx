import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serviceCatalog } from "@/content/services/catalog";
import {
  getIndustryProfile,
  getIndustryServicePageContent,
} from "@/content/industries/industries";
import { industryCombinations } from "@/content/industries/combinations";
import { ServicePageTemplate } from "@/components/ServicePageTemplate";

type Params = { group: string; service: string; industry: string };

export function generateStaticParams() {
  return Object.entries(industryCombinations).flatMap(([serviceSlug, industrySlugs]) =>
    industrySlugs.map((industrySlug) => {
      const service = serviceCatalog.find((item) => item.slug === serviceSlug);
      return {
        group: service?.group ?? "",
        service: serviceSlug,
        industry: industrySlug,
      };
    }),
  ).filter((item) => item.group);
}

export default async function ServiceIndustryPage({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  const combinations = industryCombinations[resolved.service] ?? [];
  if (!service || !combinations.includes(resolved.industry)) notFound();

  const industry = getIndustryProfile(resolved.industry);
  if (!industry) notFound();

  return <ServicePageTemplate service={service} industry={industry} />;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  const combinations = industryCombinations[resolved.service] ?? [];
  if (!service || !combinations.includes(resolved.industry)) return {};

  const industry = getIndustryProfile(resolved.industry);
  if (!industry) return {};
  const content = getIndustryServicePageContent(service, industry);
  if (!content) return {};
  const canonical = `/${resolved.group}/${resolved.service}/for/${resolved.industry}/`;

  return {
    title: content.seoTitle,
    description: content.metaDescription,
    alternates: { canonical },
  };
}
