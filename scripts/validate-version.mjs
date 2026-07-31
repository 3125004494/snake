import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { validateReleaseTag } from "./release-utils.mjs";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const tag = process.argv[2] ?? process.env.GITHUB_REF_NAME;

try {
  const version = validateReleaseTag(tag, packageJson.version);
  console.log(`Validated release tag v${version} for ${projectRoot}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
