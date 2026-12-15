/* eslint-disable @typescript-eslint/no-require-imports, @next/next/no-assign-module-variable */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const moduleCache = new Map();

function loadTypeScript(relativePath, jsx = false) {
  const filename = path.resolve(process.cwd(), relativePath);
  if (moduleCache.has(filename)) return moduleCache.get(filename);

  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      jsx: jsx ? ts.JsxEmit.ReactJSX : undefined,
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

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function renderIconBody(ServiceIcon, iconName) {
  const markup = renderToStaticMarkup(
    React.createElement(ServiceIcon, { name: iconName, size: 24 }),
  );
  const match = markup.match(/^<svg\b[^>]*>([\s\S]*)<\/svg>$/);
  if (!match) throw new Error(`Could not render SVG icon: ${iconName}`);
  return match[1];
}

function iconGroup(body, x, y, scale, strokeWidth) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="#252421" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}

function createVisual(service, content, visual, iconBodies) {
  const [leftFeature, rightFeature] = content.features;
  const groupName = service.group.replaceAll("-", " ").toUpperCase();
  const lineColor = "#252421";
  const mainIcon = iconGroup(iconBodies[visual.iconName], 423, 211, 4.75, 0.34);
  const leftIcon = iconGroup(iconBodies[visual.featureIcons[0]], 86, 248, 2.2, 0.8);
  const rightIcon = iconGroup(iconBodies[visual.featureIcons[1]], 666, 248, 2.2, 0.8);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" fill="none">
  <defs>
    <linearGradient id="surface" x1="0" y1="0" x2="960" y2="600" gradientUnits="userSpaceOnUse">
      <stop stop-color="#FAF9F5"/>
      <stop offset="1" stop-color="#EFEEE9"/>
    </linearGradient>
    <radialGradient id="halo" cx="0" cy="0" r="1" gradientTransform="matrix(0 240 -300 0 480 280)" gradientUnits="userSpaceOnUse">
      <stop stop-color="#fff" stop-opacity=".96"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="960" height="600" rx="28" fill="url(#surface)"/>
  <rect width="960" height="600" rx="28" fill="url(#halo)"/>
  <path d="M0 128H960M0 472H960M320 0V600M640 0V600" stroke="${lineColor}" stroke-opacity=".035"/>
  <circle cx="480" cy="290" r="205" stroke="${lineColor}" stroke-opacity=".045"/>
  <circle cx="480" cy="290" r="158" stroke="${lineColor}" stroke-opacity=".045"/>
  <text x="64" y="69" fill="#252421" fill-opacity=".48" font-family="Arial, sans-serif" font-size="12" letter-spacing="2.4">${escapeXml(groupName)}</text>
  <text x="64" y="104" fill="#171715" font-family="Arial, sans-serif" font-size="23" font-weight="500">${escapeXml(service.name)}</text>
  <rect x="330" y="132" width="300" height="312" rx="28" fill="#FBFAF7" fill-opacity=".82" stroke="${lineColor}" stroke-opacity=".10"/>
  <circle cx="480" cy="288" r="113" fill="#F5F4F0" stroke="${lineColor}" stroke-opacity=".08"/>
  <circle cx="480" cy="288" r="87" stroke="${lineColor}" stroke-opacity=".08"/>
  <path d="M302 279H355M605 279H658" stroke="${lineColor}" stroke-opacity=".20" stroke-dasharray="4 7"/>
  <circle cx="302" cy="279" r="3" fill="${lineColor}" fill-opacity=".35"/>
  <circle cx="658" cy="279" r="3" fill="${lineColor}" fill-opacity=".35"/>
  ${mainIcon}
  <rect x="64" y="218" width="238" height="122" rx="18" fill="#FBFAF7" fill-opacity=".94" stroke="${lineColor}" stroke-opacity=".10"/>
  <rect x="658" y="218" width="238" height="122" rx="18" fill="#FBFAF7" fill-opacity=".94" stroke="${lineColor}" stroke-opacity=".10"/>
  ${leftIcon}
  ${rightIcon}
  <text x="151" y="269" fill="#171715" font-family="Arial, sans-serif" font-size="13" font-weight="500">${escapeXml(leftFeature.title.slice(0, 25))}</text>
  <text x="151" y="291" fill="#171715" fill-opacity=".45" font-family="Arial, sans-serif" font-size="10" letter-spacing="1.2">SERVICE COMPONENT</text>
  <text x="731" y="269" fill="#171715" font-family="Arial, sans-serif" font-size="13" font-weight="500">${escapeXml(rightFeature.title.slice(0, 25))}</text>
  <text x="731" y="291" fill="#171715" fill-opacity=".45" font-family="Arial, sans-serif" font-size="10" letter-spacing="1.2">SERVICE COMPONENT</text>
  <text x="64" y="528" fill="#171715" fill-opacity=".36" font-family="Arial, sans-serif" font-size="10" letter-spacing="2">A CONCEPTUAL SERVICE VIEW</text>
  </svg>`;
}

const catalog = loadTypeScript("src/content/services/catalog.ts").serviceCatalog;
const pageContent = loadTypeScript("src/content/services/pages.ts").servicePageContent;
const serviceVisualsByUrl = loadTypeScript("src/content/services/visuals.ts").serviceVisualsByUrl;
const { ServiceIcon } = loadTypeScript("src/components/ServiceIcon.tsx", true);
const iconNames = new Set();
for (const visual of Object.values(serviceVisualsByUrl)) {
  iconNames.add(visual.iconName);
  visual.featureIcons.forEach((name) => iconNames.add(name));
}
const iconBodies = Object.fromEntries(
  [...iconNames].map((name) => [name, renderIconBody(ServiceIcon, name)]),
);

for (const service of catalog) {
  const content = pageContent[service.url];
  const visual = serviceVisualsByUrl[service.url];
  if (!content || !visual) {
    throw new Error(`Cannot generate service visual for ${service.url}.`);
  }
  const outputPath = path.resolve(process.cwd(), "public", visual.imagePath.slice(1));
  const publicRoot = path.resolve(process.cwd(), "public") + path.sep;
  if (!outputPath.startsWith(publicRoot)) {
    throw new Error(`Service visual path escapes public/: ${visual.imagePath}`);
  }
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, createVisual(service, content, visual, iconBodies), "utf8");
}

console.log(`Generated ${catalog.length} service-specific SVG illustrations.`);
