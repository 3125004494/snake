import { execFile } from "node:child_process";
import { mkdir, readFile, rm } from "node:fs/promises";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { getArtifactNames, getPortableArchiveSource } from "./release-utils.mjs";

const execFileAsync = promisify(execFile);
const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const releaseDir = fileURLToPath(new URL("../release/", import.meta.url));
const unpackedDir = fileURLToPath(new URL("../release/win-unpacked/", import.meta.url));
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const destination = fileURLToPath(
  new URL(`../release/${getArtifactNames(packageJson.version).portable}`, import.meta.url),
);

if (process.platform !== "win32") {
  throw new Error("Portable archive generation requires Windows PowerShell.");
}

await mkdir(releaseDir, { recursive: true });
await rm(destination, { force: true });

const escapeLiteral = (value) => value.replaceAll("'", "''");
const sourcePattern = getPortableArchiveSource(unpackedDir);
const command = [
  "$ErrorActionPreference = 'Stop'",
  `Compress-Archive -Path '${escapeLiteral(sourcePattern)}' -DestinationPath '${escapeLiteral(destination)}' -CompressionLevel Optimal -Force`,
].join("; ");

await execFileAsync("powershell.exe", ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", command], {
  cwd: projectRoot,
});

console.log(`Created ${destination}`);
