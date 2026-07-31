export interface ArtifactNames {
  setup: string;
  portable: string;
  checksums: string;
}

export interface ChecksumEntry {
  sha256: string;
  filename: string;
}

export function validateReleaseTag(tag: string | undefined, packageVersion: string): string;
export function getArtifactNames(version: string): ArtifactNames;
export function getPortableArchiveSource(unpackedDir: string): string;
export function formatChecksumEntries(entries: ChecksumEntry[]): string;
export function renderReleaseNotes(template: string, version: string): string;
