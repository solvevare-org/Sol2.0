import { industryRegistry } from "@/content/industries/industries";
import { industryCombinations } from "@/content/industries/combinations";
import { serviceCatalog } from "@/content/services/catalog";

export const dynamic = "force-static";

const urls = new Set(industryRegistry.map((industry) => `/for/${industry.slug}/`));

for (const [slug, industries] of Object.entries(industryCombinations)) {
  const service = serviceCatalog.find((item) => item.slug === slug);
  if (!service) continue;
  for (const industry of industries) {
    urls.add(`/${service.group}/${service.slug}/for/${industry}/`);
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
