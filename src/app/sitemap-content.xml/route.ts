export const dynamic = "force-static";

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;

export function GET() {
  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
