// Build version, injected by esbuild (define: __APP_VERSION__) at build time.
// Falls back to "dev" for local development and tests.

declare const __APP_VERSION__: string | undefined;

/** The current build version (semver from package.json, or "dev"). */
export const APP_VERSION: string =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev";

/** Format the version for display, e.g. "1.0.0" -> "v1.0.0". */
export function formatVersion(version: string): string {
  return version === "dev" ? "dev" : `v${version}`;
}