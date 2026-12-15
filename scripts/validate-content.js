/* eslint-disable @typescript-eslint/no-require-imports, @next/next/no-assign-module-variable */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");
const moduleCache = new Map();

function loadTypeScript(relativePath) {
  const filename = path.resolve(process.cwd(), relativePath);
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

const failures = [];
const catalog = loadTypeScript("src/content/services/catalog.ts").serviceCatalog;
const pageContent = loadTypeScript("src/content/services/pages.ts").servicePageContent;
const serviceVisualsModule = loadTypeScript("src/content/services/visuals.ts");
const serviceVisuals = serviceVisualsModule.serviceVisualsByUrl;
const serviceIconNames = new Set(serviceVisualsModule.SERVICE_ICON_NAMES);
const locations = loadTypeScript("src/content/locations/locations.ts").locationStates;
const industries = loadTypeScript("src/content/industries/combinations.ts").industryCombinations;
const industryContent = loadTypeScript("src/content/industries/industries.ts");

function hasPlaceholder(value) {
  if (typeof value === "string") {
    return /\[\s*(?:TO\s*FILL|PLACEHOLDER)\b|\b(?:TBD|TODO)\b/i.test(value);
  }
  if (Array.isArray(value)) return value.some(hasPlaceholder);
  if (value && typeof value === "object") return Object.values(value).some(hasPlaceholder);
  return false;
}

if (hasPlaceholder({ catalog, pageContent, locations, industryContent })) {
  failures.push("Source content contains a placeholder or editorial marker.");
}

if (!Array.isArray(catalog) || catalog.length !== 42) {
  failures.push(`Expected 42 services; found ${catalog?.length ?? 0}.`);
}

const seenUrls = new Set();
const visualImageOwners = new Map();
for (const service of catalog ?? []) {
  if (!service.slug || !service.group || !service.name || !service.url) {
    failures.push(`Incomplete service catalog entry: ${JSON.stringify(service)}`);
  }
  if (seenUrls.has(service.url)) {
    failures.push(`Duplicate service URL: ${service.url}`);
  }
  seenUrls.add(service.url);
  if (!service.problemLabel?.trim()) {
    failures.push(`Missing problem-worded label: ${service.url}`);
  }
  if (typeof service.price !== "string" && service.price !== null) {
    failures.push(`Invalid price value for ${service.url}; use a known price or null.`);
  }
  if (!/^\/[^/]+\/[^/]+\/$/.test(service.url)) {
    failures.push(`Invalid service URL format: ${service.url}`);
  }

  const visual = serviceVisuals?.[service.url];
  if (!visual) {
    failures.push(`Missing service visual mapping: ${service.url}`);
    continue;
  }
  if (!serviceIconNames.has(visual.iconName)) {
    failures.push(`Invalid service icon "${visual.iconName}" for ${service.url}`);
  }
  if (!/^\/images\/services\/[a-z0-9-]+\.svg$/.test(visual.imagePath ?? "")) {
    failures.push(`Invalid service illustration path for ${service.url}: ${visual.imagePath}`);
  } else {
    const previous = visualImageOwners.get(visual.imagePath);
    if (previous) {
      failures.push(`Duplicate service illustration assignment: ${previous} and ${service.url} use ${visual.imagePath}`);
    } else {
      visualImageOwners.set(visual.imagePath, service.url);
    }
    const imagePath = path.resolve(process.cwd(), "public", visual.imagePath.slice(1));
    if (!fs.existsSync(imagePath) || !fs.readFileSync(imagePath, "utf8").includes("<svg")) {
      failures.push(`Missing or invalid service illustration ${visual.imagePath} for ${service.url}`);
    }
  }
}

const contentUrls = Object.keys(pageContent ?? {});
for (const service of catalog ?? []) {
  const content = pageContent?.[service.url];
  if (!content) {
    failures.push(`Missing service-specific page content: ${service.url}`);
    continue;
  }
  if (!content.primaryKeyword?.trim() || !content.seoTitle?.trim() || !content.metaDescription?.trim()) {
    failures.push(`Missing service SEO content: ${service.url}`);
  }
  if (`${content.seoTitle} | Solvevare`.length > 60) {
    failures.push(`SEO title exceeds 60 characters: ${service.url}`);
  }
  if (content.metaDescription.length > 155) {
    failures.push(`Meta description exceeds 155 characters: ${service.url}`);
  }
  if (!content.headline?.trim() || !content.introduction?.trim()) {
    failures.push(`Missing service headline or introduction: ${service.url}`);
  }
  if (content.problemPairs?.length !== 4) {
    failures.push(`Expected four service problem pairs: ${service.url}`);
  }
  if (content.features?.length < 3 || content.features?.length > 6) {
    failures.push(`Expected three to six service features: ${service.url}`);
  }
  const featureIcons = serviceVisuals?.[service.url]?.featureIcons ?? [];
  const featureCount = content.features?.length ?? 0;
  if (featureIcons.length !== featureCount) {
    failures.push(`Expected one mapped feature icon per feature for ${service.url}; found ${featureIcons.length}/${featureCount}.`);
  }
  for (const iconName of featureIcons) {
    if (!serviceIconNames.has(iconName)) {
      failures.push(`Invalid feature icon "${iconName}" for ${service.url}`);
    }
  }
  if (featureIcons.length > 1 && featureIcons.every((iconName) => iconName === featureIcons[0])) {
    failures.push(`All feature cards repeat the same icon for ${service.url}`);
  }
  if (content.steps?.length < 3 || content.steps?.length > 4) {
    failures.push(`Expected three or four implementation steps: ${service.url}`);
  }
  if (content.faqs?.length < 4 || content.faqs?.length > 6) {
    failures.push(`Expected four to six service FAQs: ${service.url}`);
  }
  if (content.relatedUrls?.length < 3 || content.relatedUrls?.length > 6) {
    failures.push(`Expected three to six related services: ${service.url}`);
  }
  for (const relatedUrl of content.relatedUrls ?? []) {
    if (!(catalog ?? []).some((item) => item.url === relatedUrl)) {
      failures.push(`Broken related service link ${relatedUrl} from ${service.url}`);
    }
  }
}

for (const visualUrl of Object.keys(serviceVisuals ?? {})) {
  if (!seenUrls.has(visualUrl)) {
    failures.push(`Service visual mapping references an unregistered URL: ${visualUrl}`);
  }
}

for (const contentUrl of contentUrls) {
  if (!seenUrls.has(contentUrl)) {
    failures.push(`Page content references an unregistered service URL: ${contentUrl}`);
  }
}

const serviceTitles = new Map();
const serviceHeadlines = new Map();
const serviceKeywords = new Map();
for (const service of catalog ?? []) {
  const content = pageContent?.[service.url];
  if (!content) continue;
  for (const [map, value, label] of [
    [serviceTitles, content.seoTitle, "SEO title"],
    [serviceHeadlines, content.headline, "H1"],
    [serviceKeywords, content.primaryKeyword.toLowerCase(), "primary keyword"],
  ]) {
    const previous = map.get(value);
    if (previous) failures.push(`Duplicate service ${label} on ${previous} and ${service.url}`);
    else map.set(value, service.url);
  }
}

const getIndustryProfile = industryContent.getIndustryProfile;
const getIndustryPageContent = industryContent.getIndustryServicePageContent;
const comboTitles = new Map();
const comboHeadlines = new Map();
const comboKeywords = new Map();
for (const [slug, industrySlugs] of Object.entries(industries ?? {})) {
  const service = catalog.find((item) => item.slug === slug);
  if (!service || !seenUrls.has(service.url)) {
    failures.push(`Industry combination references missing service: ${slug}`);
    continue;
  }
  if (!Array.isArray(industrySlugs) || industrySlugs.length === 0) {
    failures.push(`Industry combination is empty: ${slug}`);
  }
  for (const industrySlug of industrySlugs) {
    const industry = getIndustryProfile(industrySlug);
    if (!industry) {
      failures.push(`Industry combination references an unregistered profile: ${slug}/${industrySlug}`);
      continue;
    }
    const content = getIndustryPageContent(service, industry);
    if (!content) {
      failures.push(`Missing service-industry content: ${slug}/${industrySlug}`);
      continue;
    }
    if (!content.primaryKeyword?.trim() || !content.seoTitle?.trim() || !content.metaDescription?.trim()) {
      failures.push(`Missing service-industry SEO content: ${slug}/${industrySlug}`);
    }
    if (`${content.seoTitle} | Solvevare`.length > 60) {
      failures.push(`Service-industry SEO title exceeds 60 characters: ${slug}/${industrySlug}`);
    }
    if (content.metaDescription.length > 155) {
      failures.push(`Service-industry meta description exceeds 155 characters: ${slug}/${industrySlug}`);
    }
    for (const [map, value, label] of [
      [comboTitles, content.seoTitle, "SEO title"],
      [comboHeadlines, content.headline, "H1"],
      [comboKeywords, content.primaryKeyword.toLowerCase(), "primary keyword"],
    ]) {
      const previous = map.get(value);
      if (previous) failures.push(`Duplicate service-industry ${label}: ${previous} and ${slug}/${industrySlug}`);
      else map.set(value, `${slug}/${industrySlug}`);
    }
  }
}

const seenLocationSlugs = new Set();
for (const state of locations ?? []) {
  if (!state.slug || !state.name || !state.abbr) {
    failures.push(`Incomplete location state: ${JSON.stringify(state)}`);
  }
  if (seenLocationSlugs.has(state.slug)) {
    failures.push(`Duplicate state slug: ${state.slug}`);
  }
  seenLocationSlugs.add(state.slug);
  if (state.status === "live") {
    failures.push(`State ${state.slug} cannot be indexed without verified local content.`);
  }

  const seenCities = new Set();
  for (const city of state.cities ?? []) {
    if (!city.slug || !city.name) {
      failures.push(`Incomplete city in ${state.slug}: ${JSON.stringify(city)}`);
    }
    if (seenCities.has(city.slug)) {
      failures.push(`Duplicate city slug in ${state.slug}: ${city.slug}`);
    }
    seenCities.add(city.slug);
    if (city.status === "live" && !city.proofClient) {
      failures.push(`Live city ${state.slug}/${city.slug} has no verified proof_client.`);
    }
  }
}

if (failures.length > 0) {
  console.error("Content validation failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Content validation passed: ${catalog.length} services, ${locations.length} states, ${comboTitles.size} service-industry pages.`);
