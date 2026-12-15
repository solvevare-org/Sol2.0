import { locationStates } from "@/content/locations/locations";
import { serviceCatalog } from "@/content/services/catalog";
import { locationTierA, locationTierB } from "@/content/locations/tiers";

export const dynamic = "force-static";

const urls = new Set<string>();

for (const state of locationStates) {
  if (state.status === "live") {
    urls.add(`/locations/${state.slug}/`);
    for (const service of serviceCatalog) {
      if (locationTierA.has(service.slug) || locationTierB.has(service.slug)) {
        urls.add(`/${service.group}/${service.slug}/${state.slug}/`);
      }
    }
  }
  for (const city of state.cities) {
    if (state.status === "live" && city.status === "live") {
      urls.add(`/locations/${state.slug}/${city.slug}/`);
      for (const service of serviceCatalog) {
        if (locationTierA.has(service.slug)) {
          urls.add(`/${service.group}/${service.slug}/${state.slug}/${city.slug}/`);
        }
      }
    }
  }
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls].map((url) => `  <url><loc>https://solvevare.com${url}</loc></url>`).join("\n")}
</urlset>`;

export function GET() {
  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
