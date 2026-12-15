export const dynamic = "force-static";

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://solvevare.com/sitemap-core.xml</loc></sitemap>
  <sitemap><loc>https://solvevare.com/sitemap-industries.xml</loc></sitemap>
  <sitemap><loc>https://solvevare.com/sitemap-locations.xml</loc></sitemap>
  <sitemap><loc>https://solvevare.com/sitemap-content.xml</loc></sitemap>
</sitemapindex>`;

export function GET() {
  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
