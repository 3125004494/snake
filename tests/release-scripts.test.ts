import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  formatChecksumEntries,
  getArtifactNames,
  getPortableArchiveSource,
  renderReleaseNotes,
  validateReleaseTag,
} from "../scripts/release-utils.mjs";

describe("release scripts", () => {
  it("accepts a strict release tag matching the package version", () => {
    expect(validateReleaseTag("v1.0.0", "1.0.0")).toBe("1.0.0");
  });

  it.each(["1.0.0", "v1.0", "v01.0.0", "v1.0.0-beta.1", "v1.0.0+build.1"])(
    "rejects invalid release tag %s",
    (tag) => {
      expect(() => validateReleaseTag(tag, "1.0.0")).toThrow(/v<major>\.<minor>\.<patch>/);
    },
  );

  it("rejects a tag that does not match the package version", () => {
    expect(() => validateReleaseTag("v1.0.1", "1.0.0")).toThrow(
      "Tag version 1.0.1 does not match package.json version 1.0.0",
    );
  });

  it("builds the fixed Windows x64 artifact names", () => {
    expect(getArtifactNames("1.0.0")).toEqual({
      setup: "YouShe-Setup-1.0.0-x64.exe",
      portable: "YouShe-Portable-1.0.0-x64.zip",
      checksums: "SHA256SUMS.txt",
    });
  });

  it("archives the contents of win-unpacked instead of adding a wrapper directory", () => {
    expect(getPortableArchiveSource("C:\\project\\release\\win-unpacked")).toBe(
      "C:\\project\\release\\win-unpacked\\*",
    );
  });

  it("formats checksums with two spaces and a trailing newline", () => {
    expect(
      formatChecksumEntries([
        { sha256: "a".repeat(64), filename: "YouShe-Setup-1.0.0-x64.exe" },
        { sha256: "b".repeat(64), filename: "YouShe-Portable-1.0.0-x64.zip" },
      ]),
    ).toBe(
      `${"a".repeat(64)}  YouShe-Setup-1.0.0-x64.exe\n` +
        `${"b".repeat(64)}  YouShe-Portable-1.0.0-x64.zip\n`,
    );
  });

  it("renders every release note version placeholder", () => {
    expect(renderReleaseNotes("# v{{VERSION}}\nSetup-{{VERSION}}\n", "1.2.3")).toBe(
      "# v1.2.3\nSetup-1.2.3\n",
    );
  });

  it("passes the tag through an environment variable instead of shell interpolation", async () => {
    const workflow = await readFile(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");

    expect(workflow).toContain("RELEASE_TAG: ${{ github.ref_name }}");
    expect(workflow).toContain("npm run validate:version -- $env:RELEASE_TAG");
    expect(workflow).not.toContain("npm run validate:version -- ${{ github.ref_name }}");
  });

  it("requires an existing tag and packages the same unpacked app tested by Playwright", async () => {
    const workflow = await readFile(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");

    expect(workflow).toContain("--verify-tag");
    expect(workflow.indexOf("npm run build:release-artifacts")).toBeLessThan(
      workflow.indexOf("npm run test:desktop"),
    );
    expect(workflow.match(/npm run pack:win/g)).toHaveLength(1);
  });
});
