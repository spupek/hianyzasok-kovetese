// Transpiles TypeScript and bundles into a single dist/bundle.js
// for static hosting / GitHub Pages.
//
// Versioning: src/index.html is a template with {{VERSION}} placeholders.
// The semver from package.json is injected into the bundle (shown in the
// footer) and rendered into the HTML asset URLs as a ?v= query string, so
// browsers always fetch fresh assets after a deploy.
import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const version = pkg.version;

await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  outfile: "dist/bundle.js",
  sourcemap: true,
  target: ["es2023"],
  define: { __APP_VERSION__: JSON.stringify(version) },
});

// Render the HTML template: replace {{VERSION}} with the current version
// (cache busting) and write it into dist.
const template = readFileSync("src/index.html", "utf8");
const html = template.replaceAll("{{VERSION}}", version);
writeFileSync("dist/index.html", html);

// Copy the stylesheet into dist so the bundle can be served alongside it.
copyFileSync("src/styles.css", "dist/styles.css");

// Copy the favicon PNGs into dist/favicon so the page can reference them.
mkdirSync("dist/favicon", { recursive: true });
copyFileSync("src/favicon/favicon-16.png", "dist/favicon/favicon-16.png");
copyFileSync("src/favicon/favicon-32.png", "dist/favicon/favicon-32.png");

// Copy the UI icon SVGs into dist/icons so the page can reference them.
mkdirSync("dist/icons", { recursive: true });
copyFileSync("src/icons/globe.svg", "dist/icons/globe.svg");

// Integration tests serve the repo root and load /src/index.html, which
// references ./bundle.js. Emit the bundle next to the HTML so no manual
// copy step is needed.
copyFileSync("dist/bundle.js", "src/bundle.js");

console.log(
  `Build complete: dist/bundle.js + dist/index.html + dist/styles.css (v${version})`,
);
