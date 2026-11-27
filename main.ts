// main.ts — entrypoint for news-image-20261127 ("The Day, in Full").
// Copies the bundled broadsheet image to the grader's output directory.
// Node 22, standard library only, no network, fully deterministic:
// every run writes the same bytes.
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1048576;
const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;

function sha256Hex(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

function readPngSize(image: Buffer): { width: number; height: number } {
  return { width: image.readUInt32BE(16), height: image.readUInt32BE(20) };
}

function loadBundledImage(): Buffer {
  const here = dirname(fileURLToPath(import.meta.url));
  const image = readFileSync(join(here, "entry.png"));
  if (image.length > MAX_BYTES) {
    throw new Error(`entry.png is ${image.length} bytes, over the 1 MiB cap`);
  }
  if (!image.subarray(0, 8).equals(PNG_MAGIC)) {
    throw new Error("entry.png does not start with the PNG signature");
  }
  const { width, height } = readPngSize(image);
  if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
    throw new Error(`entry.png is ${width}x${height}, expected 1024x1024`);
  }
  return image;
}

function deliver(image: Buffer): string {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.png");
  writeFileSync(outPath, image);
  chmodSync(outPath, 0o644);
  const written = readFileSync(outPath);
  if (sha256Hex(written) !== sha256Hex(image)) {
    throw new Error("output bytes do not match the bundled image");
  }
  return outPath;
}

const image = loadBundledImage();
const outPath = deliver(image);
console.log(`wrote ${outPath} (${image.length} bytes, sha256 ${sha256Hex(image)})`);
