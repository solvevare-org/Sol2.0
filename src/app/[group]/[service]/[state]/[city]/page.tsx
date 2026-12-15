import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serviceCatalog } from "@/content/services/catalog";
import { getServicePageContent } from "@/content/services/pages";
import { locationStates } from "@/content/locations/locations";
import { locationTierA } from "@/content/locations/tiers";
import { ServicePageTemplate } from "@/components/ServicePageTemplate";

type Params = { group: string; service: string; state: string; city: string };

export function generateStaticParams() {
  return locationStates.flatMap((state) =>
    state.cities.flatMap((city) =>
      serviceCatalog
        .filter((service) => locationTierA.has(service.slug))
        .map((service) => ({
          group: service.group,
          service: service.slug,
          state: state.slug,
          city: city.slug,
        })),
    ),
  );
}

export default async function CityLocationPage({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  const state = locationStates.find((item) => item.slug === resolved.state);
  const city = state?.cities.find((item) => item.slug === resolved.city);
  if (!service || !state || !city || !locationTierA.has(service.slug)) notFound();
  const noindex = state.status !== "live" || city.status !== "live";
  return (
    <ServicePageTemplate
      service={service}
      locationState={state}
      locationCity={city}
      noindex={noindex}
    />
  );
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const resolved = await params;
  const service = serviceCatalog.find(
    (item) => item.group === resolved.group && item.slug === resolved.service,
  );
  const state = locationStates.find((item) => item.slug === resolved.state);
  const city = state?.cities.find((item) => item.slug === resolved.city);
  const content = service ? getServicePageContent(service.url) : undefined;
  if (!service || !state || !city || !content) return {};

  const indexed = state.status === "live" && city.status === "live";
  const canonical = `/${resolved.group}/${resolved.service}/${resolved.state}/${resolved.city}/`;
  return {
    title: `${service.name} information for ${city.name}, ${state.abbr}`,
    description: `General information about ${service.name}. Contact Solvevare to confirm availability and scope for ${city.name}.`,
    alternates: { canonical },
    robots: indexed ? { index: true, follow: true } : { index: false, follow: false },
  };
}
