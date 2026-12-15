import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serviceCatalog } from "@/content/services/catalog";
import { getServicePageContent } from "@/content/services/pages";
import { ServicePageTemplate } from "@/components/ServicePageTemplate";

type Params = { group: string; service: string };

export function generateStaticParams() {
  return serviceCatalog.map((service) => ({
    group: service.group,
    service: service.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  if (!service) return {};
  const content = getServicePageContent(service.url);
  if (!content) return {};

  return {
    title: content.seoTitle,
    description: content.metaDescription,
    alternates: { canonical: service.url },
  };
}

export default async function ServicePage({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  if (!service) notFound();
  return <ServicePageTemplate service={service} />;
}
