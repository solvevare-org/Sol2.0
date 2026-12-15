/* eslint-disable @typescript-eslint/no-require-imports, @next/next/no-assign-module-variable */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

function loadTypeScript(relativePath) {
  const filename = path.resolve(process.cwd(), relativePath);
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const module = { exports: {} };
  new Function("exports", "module", output)(module.exports, module);
  return module.exports;
}

const catalog = loadTypeScript("src/content/services/catalog.ts").serviceCatalog;
const pageContent = loadTypeScript("src/content/services/pages.ts").servicePageContent;
const {
  serviceVisualsByUrl,
  SERVICE_ICON_NAMES,
} = loadTypeScript("src/content/services/visuals.ts");
const knownIcons = new Set(SERVICE_ICON_NAMES);
const failures = [];
const imageOwners = new Map();

console.log("Service visual and feature icon audit");
console.log("URL | Illustration | Service icon | Feature icons | Result");

for (const service of catalog) {
  const visual = serviceVisualsByUrl[service.url];
  const content = pageContent[service.url];
  const issues = [];

  if (!visual) {
    issues.push("missing mapping");
  } else {
    if (!knownIcons.has(visual.iconName)) issues.push(`invalid service icon: ${visual.iconName}`);
    const previousOwner = imageOwners.get(visual.imagePath);
    if (previousOwner) issues.push(`duplicate image also assigned to ${previousOwner}`);
    else imageOwners.set(visual.imagePath, service.url);

    const imagePath = path.resolve(process.cwd(), "public", visual.imagePath.slice(1));
    if (!fs.existsSync(imagePath) || !fs.readFileSync(imagePath, "utf8").includes("<svg")) {
      issues.push("missing or invalid SVG file");
    }

    for (const iconName of visual.featureIcons) {
      if (!knownIcons.has(iconName)) issues.push(`invalid feature icon: ${iconName}`);
    }
    if (content && visual.featureIcons.length !== content.features.length) {
      issues.push(`feature icon count ${visual.featureIcons.length}/${content.features.length}`);
    }
    if (visual.featureIcons.length > 1 && visual.featureIcons.every((icon) => icon === visual.featureIcons[0])) {
      issues.push("all feature cards repeat one icon");
    }
  }

  const result = issues.length ? `FAIL (${issues.join("; ")})` : "PASS";
  if (issues.length) failures.push(`${service.url}: ${issues.join("; ")}`);
  console.log(
    `${service.url} | ${visual?.imagePath ?? "—"} | ${visual?.iconName ?? "—"} | ${visual?.featureIcons?.length ?? 0}/${content?.features?.length ?? 0} | ${result}`,
  );
}

for (const url of Object.keys(serviceVisualsByUrl)) {
  if (!catalog.some((service) => service.url === url)) {
    failures.push(`Unregistered service visual mapping: ${url}`);
  }
}

if (catalog.length !== 42) failures.push(`Expected 42 services, found ${catalog.length}`);

if (failures.length) {
  console.error(`\nVisual audit failed with ${failures.length} issue(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`\nVisual audit passed: ${catalog.length} unique illustrations and complete feature icon mappings.`);
