import { serviceCatalog } from "@/content/services/catalog";

export const dynamic = "force-static";

const groups = [
  "/gohighlevel/",
  "/ai-agents/",
  "/marketing/",
  "/software/",
  "/go-to-market/",
  "/cloud/",
];

const urls = ["/", ...groups, ...serviceCatalog.map((service) => service.url)];
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>https://solvevare.com${url}</loc></url>`).join("\n")}
</urlset>`;

export function GET() {
  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
