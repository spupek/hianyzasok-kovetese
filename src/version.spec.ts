import { describe, it, expect } from "vitest";
import { formatVersion } from "./version.js";

describe("formatVersion", () => {
  it("prefixes semver versions with v", () => {
    expect(formatVersion("1.0.0")).toBe("v1.0.0");
    expect(formatVersion("2.13.4")).toBe("v2.13.4");
  });

  it("keeps the dev placeholder as-is", () => {
    expect(formatVersion("dev")).toBe("dev");
  });
});