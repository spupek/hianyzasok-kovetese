// Transpiles TypeScript and bundles into a single dist/bundle.js
// for static hosting / GitHub Pages.
import { build } from "esbuild";
import { copyFileSync } from "fs";

await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  outfile: "dist/bundle.js",
  sourcemap: true,
  target: ["es2023"],
});

// Copy the HTML entry point and stylesheet into dist so the bundle can be
// served alongside them.
copyFileSync("src/index.html", "dist/index.html");
copyFileSync("src/styles.css", "dist/styles.css");

// Integration tests serve the repo root and load /src/index.html, which
// references ./bundle.js. Emit the bundle next to the HTML so no manual
// copy step is needed.
copyFileSync("dist/bundle.js", "src/bundle.js");

console.log(
  "Build complete: dist/bundle.js + dist/index.html + dist/styles.css",
);
