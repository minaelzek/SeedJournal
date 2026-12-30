/**
 * Rasterize Seed Journal brand SVGs into the PWA / share icon set.
 * Run: node scripts/render-brand-assets.mjs
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const jobs = [
  { src: "public/icons/icon-any.svg", dest: "public/icons/icon-192.png", size: 192, flatten: "#f8f4ee" },
  { src: "public/icons/icon-any.svg", dest: "public/icons/icon-512.png", size: 512, flatten: "#f8f4ee" },
  { src: "public/icons/apple-touch.svg", dest: "public/apple-touch-icon.png", size: 180, flatten: "#f8f4ee" },
  { src: "public/icons/icon-maskable.svg", dest: "public/icons/icon-maskable-192.png", size: 192, flatten: "#f8f4ee" },
  { src: "public/icons/icon-maskable.svg", dest: "public/icons/icon-maskable-512.png", size: 512, flatten: "#f8f4ee" },
  { src: "public/icons/icon-monochrome.svg", dest: "public/icons/icon-monochrome-512.png", size: 512 },
  { src: "public/icons/favicon.svg", dest: "public/icons/favicon-32.png", size: 32, flatten: "#f8f4ee" },
  { src: "public/icons/favicon.svg", dest: "public/icons/favicon-16.png", size: 16, flatten: "#f8f4ee" },
  { src: "public/icons/favicon.svg", dest: "public/icons/favicon-48.png", size: 48, flatten: "#f8f4ee" },
  { src: "public/og.svg", dest: "public/og.png", width: 1200, height: 630 },
  { src: "public/brand/splash.svg", dest: "public/splash/apple-splash-1179x2556.png", width: 1179, height: 2556 },
  { src: "public/brand/splash.svg", dest: "public/splash/apple-splash-1290x2796.png", width: 1290, height: 2796 },
  { src: "public/brand/splash.svg", dest: "public/splash/apple-splash-2048x2732.png", width: 2048, height: 2732 },
];

function pngsToIco(pngs) {
  const count = pngs.length;
  const headerSize = 6 + count * 16;
  let offset = headerSize;
  const entries = pngs.map((png) => {
    const entry = { png, offset, size: png.bytes.length, width: png.width, height: png.height };
    offset += png.bytes.length;
    return entry;
  });
  const buffer = Buffer.alloc(offset);
  buffer.writeUInt16LE(0, 0);
  buffer.writeUInt16LE(1, 2);
  buffer.writeUInt16LE(count, 4);
  entries.forEach((entry, index) => {
    const slot = 6 + index * 16;
    buffer.writeUInt8(entry.width >= 256 ? 0 : entry.width, slot);
    buffer.writeUInt8(entry.height >= 256 ? 0 : entry.height, slot + 1);
    buffer.writeUInt8(0, slot + 2);
    buffer.writeUInt8(0, slot + 3);
    buffer.writeUInt16LE(1, slot + 4);
    buffer.writeUInt16LE(32, slot + 6);
    buffer.writeUInt32LE(entry.size, slot + 8);
    buffer.writeUInt32LE(entry.offset, slot + 12);
    entry.png.bytes.copy(buffer, entry.offset);
  });
  return buffer;
}

async function renderSvg(page, svg, width, height, flatten) {
  const html = `<!doctype html>
<html>
  <body style="margin:0;background:${flatten ?? "transparent"}">
    <div id="stage" style="width:${width}px;height:${height}px;display:grid;place-items:center;background:${flatten ?? "transparent"}">
      ${svg.replace("<svg", `<svg width="${width}" height="${height}"`)}
    </div>
  </body>
</html>`;
  await page.setViewportSize({ width, height });
  await page.setContent(html, { waitUntil: "load" });
  return page.locator("#stage").screenshot({
    type: "png",
    omitBackground: !flatten,
  });
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

try {
  for (const job of jobs) {
    const svg = await readFile(resolve(root, job.src), "utf8");
    const width = job.width ?? job.size;
    const height = job.height ?? job.size;
    const png = await renderSvg(page, svg, width, height, job.flatten);
    const dest = resolve(root, job.dest);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, png);
    console.log(`wrote ${job.dest} (${width}x${height})`);
  }

  const icoPngs = [];
  for (const size of [16, 32, 48]) {
    icoPngs.push({
      width: size,
      height: size,
      bytes: await readFile(resolve(root, `public/icons/favicon-${size}.png`)),
    });
  }
  await writeFile(resolve(root, "public/favicon.ico"), pngsToIco(icoPngs));
  console.log("wrote public/favicon.ico");
} finally {
  await browser.close();
}
