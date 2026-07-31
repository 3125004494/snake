import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pngToIco from "png-to-ico";
import sharp from "sharp";

const source = fileURLToPath(new URL("../build/icon.svg", import.meta.url));
const pngDestination = fileURLToPath(new URL("../build/icon.png", import.meta.url));
const icoDestination = fileURLToPath(new URL("../build/icon.ico", import.meta.url));
const tempDir = fileURLToPath(new URL("../build/.icon-cache/", import.meta.url));
const icoSizes = [16, 24, 32, 48, 64, 128, 256];

await mkdir(dirname(pngDestination), { recursive: true });
await rm(tempDir, { recursive: true, force: true });
await mkdir(tempDir, { recursive: true });

try {
  await sharp(source).resize(512, 512).png().toFile(pngDestination);

  const icoInputs = await Promise.all(
    icoSizes.map(async (size) => {
      const output = fileURLToPath(new URL(`../build/.icon-cache/icon-${size}.png`, import.meta.url));
      await sharp(source).resize(size, size).png().toFile(output);
      return output;
    }),
  );

  await writeFile(icoDestination, await pngToIco(icoInputs));
} finally {
  await rm(tempDir, { recursive: true, force: true });
}

console.log(`Created ${pngDestination} and ${icoDestination}`);
