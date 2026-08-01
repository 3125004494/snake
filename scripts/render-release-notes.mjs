import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { renderReleaseNotes } from "./release-utils.mjs";

const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const template = await readFile(new URL("../.github/release-notes.md", import.meta.url), "utf8");
const destination = fileURLToPath(new URL("../release/release-notes.md", import.meta.url));

await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, renderReleaseNotes(template, packageJson.version), "utf8");
console.log(`Created ${destination}`);
