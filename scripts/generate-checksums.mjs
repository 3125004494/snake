import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { formatChecksumEntries, getArtifactNames } from "./release-utils.mjs";

const releaseUrl = new URL("../release/", import.meta.url);
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const names = getArtifactNames(packageJson.version);
const artifactPaths = [
  fileURLToPath(new URL(names.setup, releaseUrl)),
  fileURLToPath(new URL(names.portable, releaseUrl)),
];

async function sha256File(path) {
  await access(path);
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk);
  }
  return hash.digest("hex");
}

const entries = await Promise.all(
  artifactPaths.map(async (path) => ({ sha256: await sha256File(path), filename: basename(path) })),
);
const destination = fileURLToPath(new URL(names.checksums, releaseUrl));

await writeFile(destination, formatChecksumEntries(entries), "utf8");
console.log(`Created ${destination}`);
