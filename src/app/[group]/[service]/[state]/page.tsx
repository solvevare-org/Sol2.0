import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serviceCatalog } from "@/content/services/catalog";
import { getServicePageContent } from "@/content/services/pages";
import { locationStates } from "@/content/locations/locations";
import { locationTierA, locationTierB } from "@/content/locations/tiers";
import { ServicePageTemplate } from "@/components/ServicePageTemplate";

type Params = { group: string; service: string; state: string };

export function generateStaticParams() {
  return locationStates.flatMap((state) =>
    serviceCatalog
      .filter((service) => locationTierA.has(service.slug) || locationTierB.has(service.slug))
      .map((service) => ({
        group: service.group,
        service: service.slug,
        state: state.slug,
      })),
  );
}

export default async function StateLocationPage({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  const state = locationStates.find((item) => item.slug === resolved.state);
  if (!service || !state || (!locationTierA.has(service.slug) && !locationTierB.has(service.slug))) {
    notFound();
  }
  const noindex = state.status !== "live";
  return <ServicePageTemplate service={service} locationState={state} noindex={noindex} />;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  const state = locationStates.find((item) => item.slug === resolved.state);
  const content = service ? getServicePageContent(service.url) : undefined;
  if (!service || !state || !content) return {};

  const canonical = `/${resolved.group}/${resolved.service}/${resolved.state}/`;
  return {
    title: `${service.name} information for ${state.name}`,
    description: `General information about ${service.name}. Contact Solvevare to confirm availability and scope for ${state.name}.`,
    alternates: { canonical },
    robots: state.status === "live" ? { index: true, follow: true } : { index: false, follow: false },
  };
}
