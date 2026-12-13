// Transpiles TypeScript and bundles into a single dist/bundle.js
// for static hosting / GitHub Pages.
//
// Versioning: the semver from package.json is injected into the bundle
// (shown in the footer) and appended to asset URLs in index.html as a
// ?v= query string, so browsers always fetch fresh assets after a deploy.
import { build } from "esbuild";
import { copyFileSync, readFileSync, writeFileSync } from "fs";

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

// Copy the HTML entry point and stylesheet into dist so the bundle can be
// served alongside them.
copyFileSync("src/index.html", "dist/index.html");
copyFileSync("src/styles.css", "dist/styles.css");

// Cache busting: rewrite asset references in the deployed HTML so every
// deploy gets a new URL (?v=<version>) and browsers bypass their cache.
const htmlPath = "dist/index.html";
const html = readFileSync(htmlPath, "utf8").replaceAll(
  /(\.\/(?:bundle\.js|styles\.css))(?!\?)/g,
  `$1?v=${version}`,
);
writeFileSync(htmlPath, html);

// Integration tests serve the repo root and load /src/index.html, which
// references ./bundle.js. Emit the bundle next to the HTML so no manual
// copy step is needed.
copyFileSync("dist/bundle.js", "src/bundle.js");

console.log(
  `Build complete: dist/bundle.js + dist/index.html + dist/styles.css (v${version})`,
);
