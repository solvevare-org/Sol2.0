import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locationStates } from "@/content/locations/locations";
import { serviceCatalog } from "@/content/services/catalog";
import { locationTierA } from "@/content/locations/tiers";
import { RevealText } from "@/components/RevealText";
import { BentoCard } from "@/components/BentoCard";

type Params = { state: string; city: string };

export function generateStaticParams() {
  return locationStates.flatMap((state) =>
    state.cities.map((city) => ({ state: state.slug, city: city.slug })),
  );
}

export default async function LocationCityHub({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const state = locationStates.find((item) => item.slug === resolved.state);
  const city = state?.cities.find((item) => item.slug === resolved.city);
  if (!state || !city) notFound();
  const services = serviceCatalog.filter((service) => locationTierA.has(service.slug));

  return (
    <article>
      <section className="section-space">
        <div className="site-container">
          <p className="eyebrow">Locations</p>
          <RevealText as="h1" className="editorial-heading mt-7 text-[clamp(52px,7vw,88px)]">
            Solvevare services in {city.name}, {state.name}
          </RevealText>
          <p className="mt-6 max-w-3xl text-[#3a3a3c]">
            Review general service information below. This page does not represent local client results or make claims about work delivered in {city.name}.
          </p>
        </div>
      </section>
      <section className="section-space section-rule">
        <div className="site-container grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <BentoCard key={service.url} className="p-5">
              <Link href={`/${service.group}/${service.slug}/${state.slug}/${city.slug}/`} className="block">
                {service.name}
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
  const state = locationStates.find((item) => item.slug === resolved.state);
  const city = state?.cities.find((item) => item.slug === resolved.city);
  if (!state || !city) return {};
  const indexed = state.status === "live" && city.status === "live";
  return {
    title: `Solvevare Service Information for ${city.name}, ${state.abbr}`,
    description: `General information about Solvevare services for ${city.name}. Contact Solvevare to confirm availability and project scope.`,
    alternates: { canonical: `/locations/${state.slug}/${city.slug}/` },
    robots: indexed ? { index: true, follow: true } : { index: false, follow: false },
  };
}
