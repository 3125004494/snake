const STRICT_RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function validateReleaseTag(tag, packageVersion) {
  const match = STRICT_RELEASE_TAG.exec(tag ?? "");

  if (!match) {
    throw new Error(`Release tag must match v<major>.<minor>.<patch>; received ${tag || "<empty>"}`);
  }

  const tagVersion = match.slice(1).join(".");
  if (tagVersion !== packageVersion) {
    throw new Error(
      `Tag version ${tagVersion} does not match package.json version ${packageVersion}`,
    );
  }

  return tagVersion;
}

export function getArtifactNames(version) {
  return {
    setup: `YouShe-Setup-${version}-x64.exe`,
    portable: `YouShe-Portable-${version}-x64.zip`,
    checksums: "SHA256SUMS.txt",
  };
}

export function getPortableArchiveSource(unpackedDir) {
  return `${unpackedDir}\\*`;
}

export function formatChecksumEntries(entries) {
  return `${entries.map(({ sha256, filename }) => `${sha256}  ${filename}`).join("\n")}\n`;
}

export function renderReleaseNotes(template, version) {
  return template.replaceAll("{{VERSION}}", version);
}
