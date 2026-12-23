/* eslint-disable @typescript-eslint/no-require-imports, @next/next/no-assign-module-variable */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const root = process.cwd();
const buildDirectory = path.join(root, ".next");
const outputDirectory = path.join(buildDirectory, "server", "app");
const docsDirectory = path.join(root, "docs");
const reportPath = path.join(buildDirectory, "content-audit-report.csv");
const isVercelBuild = process.env.VERCEL === "1";
fs.mkdirSync(docsDirectory, { recursive: true });
const errors = [];
const moduleCache = new Map();

function loadTypeScript(relativePath) {
  const filename = path.resolve(root, relativePath);
  if (moduleCache.has(filename)) return moduleCache.get(filename);
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const module = { exports: {} };
  moduleCache.set(filename, module.exports);
  const localRequire = (specifier) => {
    if (specifier.startsWith("@/")) {
      return loadTypeScript(path.join("src", `${specifier.slice(2)}.ts`));
    }
    return require(specifier);
  };
  new Function("exports", "module", "require", output)(
    module.exports,
    module,
    localRequire,
  );
  return module.exports;
}

function collectFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? collectFiles(filename) : [filename];
  });
}

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x2F;/g, "/")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function textContent(value) {
  return decodeHtml(value.replace(/<[^>]*>/g, ""))
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getAttribute(html, name) {
  const match = html.match(new RegExp(`\\b${name}=["']([^"']*)["']`, "i"));
  return match ? decodeHtml(match[1]) : "";
}

function urlFromHtmlFile(filename) {
  const relative = path.relative(outputDirectory, filename).replace(/\\/g, "/");
  if (relative === "index.html") return "/";
  const route = relative.replace(/(?:\/index)?\.html$/, "").replace(/^\/+|\/+$/g, "");
  return route ? `/${route}/` : "/";
}

function normalizeRoute(url) {
  const pathname = decodeURIComponent(new URL(url, "https://solvevare.com").pathname);
  const route = pathname.replace(/^\/+|\/+$/g, "");
  return route ? `/${route}/` : "/";
}

function routeFile(url) {
  const route = normalizeRoute(url).replace(/^\/+|\/+$/g, "") || "index";
  const flatFile = path.join(outputDirectory, `${route}.html`);
  const indexFile = path.join(outputDirectory, route, "index.html");
  return fs.existsSync(flatFile) || !fs.existsSync(indexFile) ? flatFile : indexFile;
}

function normalizeText(value) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function csvEscape(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((cell) => cell.length)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (field.length || row.length) {
    row.push(field.replace(/\r$/, ""));
    if (row.some((cell) => cell.length)) rows.push(row);
  }
  return rows;
}

const prerenderManifestPath = path.join(buildDirectory, "prerender-manifest.json");
if (!fs.existsSync(prerenderManifestPath) || (!isVercelBuild && !fs.existsSync(outputDirectory))) {
  console.error("Next.js production output is missing. Run npm run build first.");
  process.exit(1);
}

const prerenderManifest = JSON.parse(
  fs.readFileSync(prerenderManifestPath, "utf8"),
);
const prerenderedRoutes = new Set(
  Object.entries(prerenderManifest.routes)
    .filter(([route, details]) =>
      !route.startsWith("/_") &&
      route !== "/404" &&
      details.routeType === "page" &&
      details.response === "complete" &&
      details.compute === "static" &&
      details.htmlSize > 0,
    )
    .map(([route]) => normalizeRoute(route)),
);

const { serviceCatalog } = loadTypeScript("src/content/services/catalog.ts");
const { locationStates } = loadTypeScript("src/content/locations/locations.ts");
const { locationTierA, locationTierB } = loadTypeScript("src/content/locations/tiers.ts");
const { industryCombinations } = loadTypeScript("src/content/industries/combinations.ts");
const industryContent = loadTypeScript("src/content/industries/industries.ts");
const { industryRegistry } = industryContent;
const { servicePageContent } = loadTypeScript("src/content/services/pages.ts");
const { serviceVisualsByUrl } = loadTypeScript("src/content/services/visuals.ts");
const keywordByUrl = new Map();
for (const service of serviceCatalog) {
  const content = servicePageContent[service.url];
  if (content) keywordByUrl.set(service.url, content.primaryKeyword);
}
for (const industry of industryRegistry) {
  keywordByUrl.set(`/for/${industry.slug}/`, industry.primaryKeyword);
}
for (const [serviceSlug, industrySlugs] of Object.entries(industryCombinations)) {
  const service = serviceCatalog.find((item) => item.slug === serviceSlug);
  if (!service) continue;
  for (const industrySlug of industrySlugs) {
    const industry = industryContent.getIndustryProfile(industrySlug);
    const content = industry
      ? industryContent.getIndustryServicePageContent(service, industry)
      : undefined;
    if (content) {
      keywordByUrl.set(
        `/${service.group}/${service.slug}/for/${industrySlug}/`,
        content.primaryKeyword,
      );
    }
  }
}

const expectedRoutes = new Set([
  "/",
  "/services/",
  "/contact/",
  "/gohighlevel/",
  "/ai-agents/",
  "/marketing/",
  "/software/",
  "/go-to-market/",
  "/cloud/",
  ...serviceCatalog.map((service) => service.url),
  ...industryRegistry.map((industry) => `/for/${industry.slug}/`),
]);

for (const [serviceSlug, industrySlugs] of Object.entries(industryCombinations)) {
  const service = serviceCatalog.find((item) => item.slug === serviceSlug);
  if (!service) {
    errors.push(`Industry sitemap references unknown service: ${serviceSlug}`);
    continue;
  }
  for (const industrySlug of industrySlugs) {
    expectedRoutes.add(`/${service.group}/${service.slug}/for/${industrySlug}/`);
  }
}

for (const state of locationStates) {
  expectedRoutes.add(`/locations/${state.slug}/`);
  for (const city of state.cities) {
    expectedRoutes.add(`/locations/${state.slug}/${city.slug}/`);
  }
  for (const service of serviceCatalog) {
    if (locationTierA.has(service.slug) || locationTierB.has(service.slug)) {
      expectedRoutes.add(`/${service.group}/${service.slug}/${state.slug}/`);
    }
    for (const city of state.cities) {
      if (locationTierA.has(service.slug)) {
        expectedRoutes.add(`/${service.group}/${service.slug}/${state.slug}/${city.slug}/`);
      }
    }
  }
}

const sitemapNames = [
  "sitemap-core.xml",
  "sitemap-industries.xml",
  "sitemap-locations.xml",
  "sitemap-content.xml",
];
if (isVercelBuild) {
  for (const expected of expectedRoutes) {
    if (!prerenderedRoutes.has(normalizeRoute(expected))) {
      errors.push(`Expected static route is missing: ${expected}`);
    }
  }
  for (const route of ["/robots.txt", "/sitemap.xml", ...sitemapNames.map((name) => `/${name}`)]) {
    const details = prerenderManifest.routes[route];
    if (
      !details ||
      details.routeType !== "route" ||
      details.response !== "complete" ||
      details.compute !== "static"
    ) {
      errors.push(`Expected static route handler is missing: ${route}`);
    }
  }

  if (errors.length) {
    console.error(`Generated route manifest audit failed: ${errors.length} route error(s).`);
    for (const error of [...new Set(errors)]) console.error(`- ${error}`);
    process.exit(1);
  }

  console.log(
    `Vercel route manifest audit passed: ${expectedRoutes.size} static pages and ${sitemapNames.length + 2} route handlers. Skipped HTML and sitemap body checks because the Vercel adapter relocates build files before npm postbuild.`,
  );
  process.exit(0);
}

for (const expected of expectedRoutes) {
  if (!prerenderedRoutes.has(normalizeRoute(expected))) {
    errors.push(`Expected static route is missing: ${expected}`);
  }
}

const htmlFiles = collectFiles(outputDirectory).filter((filename) => filename.endsWith(".html"));
const rows = [];
const routeByUrl = new Map();
const titleOwners = new Map();
const h1Owners = new Map();
const descriptionOwners = new Map();

for (const filename of htmlFiles) {
  const url = urlFromHtmlFile(filename);
  if (url === "/404/" || url.startsWith("/_")) continue;
  const html = fs.readFileSync(filename, "utf8");
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descriptionTag = (html.match(/<meta\b[^>]*name=["']description["'][^>]*>/i) || [""])[0];
  const canonicalTag = (html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [""])[0];
  const robotsTag = (html.match(/<meta\b[^>]*name=["']robots["'][^>]*>/i) || [""])[0];
  const title = titleMatch ? textContent(titleMatch[1]) : "";
  const description = getAttribute(descriptionTag, "content");
  const canonical = getAttribute(canonicalTag, "href");
  const robots = getAttribute(robotsTag, "content").toLowerCase();
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) => textContent(match[1]));
  const h1 = headings[0] ?? "";
  const placeholderMatches = html.match(/\[\s*(?:TO\s*FILL|PLACEHOLDER|TBD|TODO)\b[^\]]*\]/gi) ?? [];
  const pageErrors = [];

  if (!title) pageErrors.push("empty title");
  if (!description.trim()) pageErrors.push("empty meta description");
  if (headings.length !== 1 || !h1) pageErrors.push(`expected one non-empty H1, found ${headings.length}`);
  if (placeholderMatches.length) pageErrors.push("placeholder in generated HTML");
  if (!canonical) pageErrors.push("missing canonical");
  else if (new URL(canonical, "https://solvevare.com").pathname !== url) pageErrors.push("canonical is not self-referencing");

  const page = {
    url,
    filename,
    title,
    description,
    h1,
    robots,
    canonical,
    placeholders: placeholderMatches.length,
    brokenLinks: [],
    errors: pageErrors,
  };
  rows.push(page);
  routeByUrl.set(url, page);

  const titleKey = normalizeText(title);
  const h1Key = normalizeText(h1);
  const descriptionKey = normalizeText(description);
  if (titleKey) {
    const previous = titleOwners.get(titleKey);
    if (previous) {
      previous.errors.push("duplicate title");
      page.errors.push("duplicate title");
    } else titleOwners.set(titleKey, page);
  }
  if (h1Key) {
    const previous = h1Owners.get(h1Key);
    if (previous) {
      previous.errors.push("duplicate H1");
      page.errors.push("duplicate H1");
    } else h1Owners.set(h1Key, page);
  }
  if (descriptionKey) {
    const previous = descriptionOwners.get(descriptionKey);
    if (previous) {
      previous.errors.push("duplicate meta description");
      page.errors.push("duplicate meta description");
    } else descriptionOwners.set(descriptionKey, page);
  }
}

for (const actual of routeByUrl.keys()) {
  if (!expectedRoutes.has(actual)) errors.push(`Unexpected static HTML route: ${actual}`);
}

for (const page of rows) {
  const html = fs.readFileSync(page.filename, "utf8");
  const hrefs = [...html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)].map((match) =>
    decodeHtml(match[1]),
  );
  for (const href of hrefs) {
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
      continue;
    }
    let target;
    try {
      target = new URL(href, `https://solvevare.com${page.url}`);
    } catch {
      page.brokenLinks.push(href);
      continue;
    }
    if (target.hostname !== "solvevare.com") continue;
    const targetPath = decodeURIComponent(target.pathname);
    const targetFilename = routeFile(targetPath);
    if (!fs.existsSync(targetFilename)) page.brokenLinks.push(href);
  }
  if (page.brokenLinks.length) page.errors.push("broken internal link");
}

const servicesPage = routeByUrl.get("/services/");
if (!servicesPage) {
  errors.push("Services directory page was not generated.");
} else {
  const servicesHtml = fs.readFileSync(servicesPage.filename, "utf8");
  const anchorMatches = [...servicesHtml.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  for (const service of serviceCatalog) {
    const serviceAnchors = anchorMatches.filter((match) => decodeHtml(match[1]) === service.url);
    if (serviceAnchors.length !== 1) {
      servicesPage.errors.push(
        `expected one directory link for ${service.url}, found ${serviceAnchors.length}`,
      );
      continue;
    }

    const sectionMatch = servicesHtml.match(
      new RegExp(
        `<section\\b(?=[^>]*\\bid=["']${service.group}["'])[^>]*>([\\s\\S]*?)<\\/section>`,
        "i",
      ),
    );
    if (!sectionMatch || !sectionMatch[1].includes(serviceAnchors[0][0])) {
      servicesPage.errors.push(`service link ${service.url} is outside its category`);
    }
    if (!/<svg\b[^>]*\bdata-service-icon=/i.test(serviceAnchors[0][2])) {
      servicesPage.errors.push(`service link ${service.url} has no visible icon`);
    }

    const detailPage = routeByUrl.get(service.url);
    if (!detailPage) continue;
    const detailHtml = fs.readFileSync(detailPage.filename, "utf8");
    if (!/<svg\b[^>]*\bdata-service-icon=/i.test(detailHtml)) {
      detailPage.errors.push("service page has no rendered service icon");
    }
    const visual = serviceVisualsByUrl[service.url];
    if (!visual) {
      detailPage.errors.push("service page has no mapped illustration");
      continue;
    }
    const publicImage = path.join(root, "public", visual.imagePath.slice(1));
    if (!fs.existsSync(publicImage) || !detailHtml.includes(visual.imagePath)) {
      detailPage.errors.push(`service illustration is missing from generated page or public assets: ${visual.imagePath}`);
    }
    for (const iconName of visual.featureIcons) {
      if (!detailHtml.includes(`data-service-icon="${iconName}"`)) {
        detailPage.errors.push(`feature icon was not rendered: ${iconName}`);
      }
    }
  }
}

const sitemapUrls = new Set();
const sitemapFiles = new Map();
for (const name of sitemapNames) {
  const filename = path.join(outputDirectory, `${name}.body`);
  if (!fs.existsSync(filename)) {
    errors.push(`Missing sitemap file: ${name}`);
    continue;
  }
  const xml = fs.readFileSync(filename, "utf8");
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/gi)].map((match) => decodeHtml(match[1].trim()));
  sitemapFiles.set(name, urls);
  for (const absoluteUrl of urls) {
    const pathname = new URL(absoluteUrl).pathname;
    sitemapUrls.add(pathname);
    const page = routeByUrl.get(pathname);
    if (!page) errors.push(`${name} contains a URL without generated HTML: ${pathname}`);
    else if (page.robots.includes("noindex")) {
      page.errors.push("noindex URL appears in sitemap");
      errors.push(`${name} contains a noindex URL: ${pathname}`);
    } else if (new URL(page.canonical, "https://solvevare.com").pathname !== pathname) {
      page.errors.push("sitemap URL canonical mismatch");
      errors.push(`${name} contains a URL with a different canonical: ${pathname}`);
    }
  }
}

for (const state of locationStates) {
  const locationRoutes = [
    `/locations/${state.slug}/`,
    ...state.cities.map((city) => `/locations/${state.slug}/${city.slug}/`),
  ];
  for (const service of serviceCatalog) {
    if (locationTierA.has(service.slug) || locationTierB.has(service.slug)) {
      locationRoutes.push(`/${service.group}/${service.slug}/${state.slug}/`);
    }
    for (const city of state.cities) {
      if (locationTierA.has(service.slug)) {
        locationRoutes.push(`/${service.group}/${service.slug}/${state.slug}/${city.slug}/`);
      }
    }
  }
  for (const url of locationRoutes) {
    const page = routeByUrl.get(url);
    if (!page) continue;
    if (state.status !== "live" && !page.robots.includes("noindex")) {
      page.errors.push("draft location is indexable");
      errors.push(`Draft location is not noindex: ${url}`);
    }
    if (sitemapUrls.has(url)) {
      page.errors.push("location URL appears in sitemap");
      errors.push(`Location URL appears in a sitemap: ${url}`);
    }
  }
}

const requiredCore = [
  "/",
  "/gohighlevel/",
  "/ai-agents/",
  "/marketing/",
  "/software/",
  "/go-to-market/",
  "/cloud/",
  ...serviceCatalog.map((service) => service.url),
];
const coreUrls = new Set((sitemapFiles.get("sitemap-core.xml") ?? []).map((value) => new URL(value).pathname));
for (const url of requiredCore) {
  if (!coreUrls.has(url)) errors.push(`Core sitemap is missing an expected URL: ${url}`);
}
const industryUrls = new Set(
  (sitemapFiles.get("sitemap-industries.xml") ?? []).map((value) => new URL(value).pathname),
);
const expectedIndustryUrls = [
  ...industryRegistry.map((industry) => `/for/${industry.slug}/`),
  ...Object.entries(industryCombinations).flatMap(([serviceSlug, industrySlugs]) => {
    const service = serviceCatalog.find((item) => item.slug === serviceSlug);
    return service
      ? industrySlugs.map((industrySlug) => `/${service.group}/${service.slug}/for/${industrySlug}/`)
      : [];
  }),
];
for (const url of expectedIndustryUrls) {
  if (!industryUrls.has(url)) errors.push(`Industry sitemap is missing an expected URL: ${url}`);
}

for (const page of rows) {
  const inSitemap = sitemapUrls.has(page.url);
  const type = page.url.startsWith("/for/")
    ? "industry_hub"
    : page.url.includes("/for/")
      ? "service_industry"
      : page.url.match(/^\/[^/]+\/[^/]+\/[^/]+\/[^/]+\/$/)
        ? "location_city_service"
        : page.url.match(/^\/[^/]+\/[^/]+\/[^/]+\/$/) && !page.url.startsWith("/locations/")
          ? "location_state_service"
          : page.url.startsWith("/locations/")
            ? page.url.split("/").filter(Boolean).length === 2
              ? "location_state_hub"
              : "location_city_hub"
            : serviceCatalog.some((service) => service.url === page.url)
              ? "service"
              : ["/gohighlevel/", "/ai-agents/", "/marketing/", "/software/", "/go-to-market/", "/cloud/"].includes(page.url)
                ? "group_hub"
                : page.url === "/services/"
                  ? "services"
                  : page.url === "/contact/"
                    ? "contact"
                    : "homepage";
  page.type = type;
  page.inSitemap = inSitemap;
}

const keywordMapPath = path.join(docsDirectory, "page-keyword-map.csv");
if (!fs.existsSync(keywordMapPath)) {
  errors.push("Page keyword map is missing.");
} else {
  const matrix = parseCsv(fs.readFileSync(keywordMapPath, "utf8"));
  const headers = matrix[0] ?? [];
  const keywordRows = matrix.slice(1).map((cells) =>
    Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""])),
  );
  const seenKeywordRows = new Set();
  for (const row of keywordRows) {
    const page = routeByUrl.get(row.URL);
    if (!page) {
      errors.push(`Keyword map URL has no generated page: ${row.URL}`);
      continue;
    }
    if (seenKeywordRows.has(row.URL)) errors.push(`Duplicate keyword-map URL: ${row.URL}`);
    seenKeywordRows.add(row.URL);
    const keyword = keywordByUrl.get(row.URL);
    if (keyword) row["Primary Keyword"] = keyword;
    row["Current Title"] = page.title;
    row["Current Meta Description"] = page.description;
    row.Canonical = page.canonical;
    row["Current Robots"] = page.robots;
    row["Indexing Directive"] = page.robots.includes("noindex") ? "noindex" : "index";
    row.Indexability = page.robots.includes("noindex")
      ? "NOINDEX - draft; clean content"
      : "INDEXABLE - content checked";
    row["Current H1"] = page.h1;
    row["Proposed SEO Title"] = page.title;
    row["Proposed Meta Description"] = page.description;
    row["Proposed H1"] = page.h1;
    row["Contains Placeholder"] = page.placeholders ? "yes" : "no";
    row["Content Completion"] =
      page.type.startsWith("location_")
        ? "clean draft; noindex until local proof is verified"
        : "complete";
  }
  if (keywordRows.length !== expectedRoutes.size) {
    errors.push(`Keyword map has ${keywordRows.length} rows; expected ${expectedRoutes.size}.`);
  }
  const keywordOwners = new Map();
  for (const row of keywordRows) {
    if (row["Indexing Directive"] === "noindex") continue;
    const keyword = normalizeText(row["Primary Keyword"] ?? "");
    if (!keyword) {
      errors.push(`Indexable URL has no primary keyword: ${row.URL}`);
      continue;
    }
    const previous = keywordOwners.get(keyword);
    if (previous) errors.push(`Duplicate primary keyword "${keyword}" on ${previous} and ${row.URL}`);
    else keywordOwners.set(keyword, row.URL);
  }
  if (headers.length && process.argv.includes("--refresh-keyword-map")) {
    const refreshed = [
      headers,
      ...keywordRows.map((row) => headers.map((header) => row[header] ?? "")),
    ]
      .map((row) => row.map(csvEscape).join(","))
      .join("\n");
    fs.writeFileSync(keywordMapPath, `${refreshed}\n`, "utf8");
  }
}

const reportHeaders = [
  "URL",
  "Page Type",
  "Status",
  "Robots",
  "In Sitemap",
  "Canonical",
  "Title",
  "H1",
  "Placeholder Count",
  "Broken Internal Links",
  "Issues",
];
const report = [
  reportHeaders,
  ...rows
    .sort((a, b) => a.url.localeCompare(b.url))
    .map((page) => [
      page.url,
      page.type,
      page.errors.length ? "FAIL" : "PASS",
      page.robots,
      page.inSitemap ? "yes" : "no",
      page.canonical,
      page.title,
      page.h1,
      page.placeholders,
      page.brokenLinks.join(" | "),
      page.errors.join(" | "),
    ]),
].map((row) => row.map(csvEscape).join(",")).join("\n");
fs.writeFileSync(reportPath, `${report}\n`, "utf8");

const failedPages = rows.filter((page) => page.errors.length);
if (errors.length || failedPages.length) {
  console.error(`Generated content audit failed: ${failedPages.length} failing page(s), ${errors.length} route/sitemap error(s).`);
  for (const error of [...new Set(errors)]) console.error(`- ${error}`);
  for (const page of failedPages.slice(0, 30)) {
    console.error(`- ${page.url}: ${page.errors.join(", ")}`);
  }
  console.error(`Full URL-by-URL report: ${reportPath}`);
  process.exit(1);
}

console.log(`Generated content audit passed: ${rows.length} pages. Report: ${reportPath}`);
