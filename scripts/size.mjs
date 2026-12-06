import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// Budget set at post-Part-A1 measured size (188,019 B = 183.6 KiB) + 10% headroom (~202 KiB),
// keeping room for lazy-loaded Phase 2.4 header controls (Language select + Simple view toggle).
export const ROOT_JS_GZIP_BUDGET_BYTES = 206_821;

function measureRootRouteGzipBytes() {
  const htmlPath = path.join(process.cwd(), ".next", "server", "app", "index.html");
  if (!fs.existsSync(htmlPath)) {
    throw new Error("Missing .next/server/app/index.html. Run `npm run build` before `npm run size`.");
  }

  const html = fs.readFileSync(htmlPath, "utf8");
  const scripts = [
    ...new Set(
      [...html.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)].map((m) => m[1]),
    ),
  ];

  let totalBytes = 0;
  const details = [];

  for (const rel of scripts) {
    const diskPath = path.join(process.cwd(), rel.replace(/^\/_next\//, ".next/"));
    const buf = fs.readFileSync(diskPath);
    const gzBytes = zlib.gzipSync(buf).length;
    totalBytes += gzBytes;
    details.push({ rel, gzBytes });
  }

  return { totalBytes, details };
}

function main() {
  const { totalBytes, details } = measureRootRouteGzipBytes();
  const kib = (totalBytes / 1024).toFixed(1);
  const budgetKib = (ROOT_JS_GZIP_BUDGET_BYTES / 1024).toFixed(1);

  process.stdout.write(
    `Root / first-load JS: ${kib} KiB (${totalBytes} B) gzip across ${details.length} chunks [budget: ${budgetKib} KiB (${ROOT_JS_GZIP_BUDGET_BYTES} B)]\n`,
  );

  if (totalBytes > ROOT_JS_GZIP_BUDGET_BYTES) {
    process.stderr.write(
      `Bundle size exceeded budget by ${totalBytes - ROOT_JS_GZIP_BUDGET_BYTES} B.\n`,
    );
    process.exit(1);
  }
}

main();
