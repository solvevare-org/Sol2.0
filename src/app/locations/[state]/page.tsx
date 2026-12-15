import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { locationStates } from "@/content/locations/locations";
import { serviceCatalog } from "@/content/services/catalog";
import { locationTierA, locationTierB } from "@/content/locations/tiers";
import { RevealText } from "@/components/RevealText";
import { BentoCard } from "@/components/BentoCard";

type Params = { state: string };

export function generateStaticParams() {
  return locationStates.map((state) => ({ state: state.slug }));
}

export default async function LocationStateHub({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const state = locationStates.find((item) => item.slug === resolved.state);
  if (!state) notFound();
  const services = serviceCatalog.filter(
    (service) => locationTierA.has(service.slug) || locationTierB.has(service.slug),
  );

  return (
    <article>
      <section className="section-space">
        <div className="site-container">
          <p className="eyebrow">Locations</p>
          <RevealText as="h1" className="editorial-heading mt-7 text-[clamp(52px,7vw,88px)]">
            Solvevare services in {state.name}
          </RevealText>
          <p className="mt-6 max-w-3xl text-[#3a3a3c]">
            Browse general service information below. Confirm availability and any location-specific requirements before making a decision.
          </p>
        </div>
      </section>
      <section className="section-space section-rule">
        <div className="site-container grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="editorial-heading text-[clamp(34px,4vw,52px)]">Services</h2>
            <div className="mt-5 grid gap-3">
              {services.map((service) => (
                <BentoCard key={service.url} className="p-5">
                  <Link href={`/${service.group}/${service.slug}/${state.slug}/`} className="block">
                    {service.name}
                  </Link>
                </BentoCard>
              ))}
            </div>
          </div>
          <div>
            <h2 className="editorial-heading text-[clamp(34px,4vw,52px)]">Cities</h2>
            <div className="mt-5 grid gap-3">
              {state.cities.map((city) => (
                <BentoCard key={city.slug} className="p-5">
                  <Link href={`/locations/${state.slug}/${city.slug}/`} className="block">
                    {city.name}
                  </Link>
                </BentoCard>
              ))}
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const resolved = await params;
  const state = locationStates.find((item) => item.slug === resolved.state);
  if (!state) return {};
  return {
    title: `Solvevare Services in ${state.name}`,
    description: `General information about Solvevare services for ${state.name}. Confirm availability and any location-specific requirements directly.`,
    alternates: { canonical: `/locations/${state.slug}/` },
    robots: state.status === "live" ? { index: true, follow: true } : { index: false, follow: false },
  };
}
