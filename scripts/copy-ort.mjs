/* Self-host the ONNX Runtime Web WASM binaries.
 *
 * The app imports the WASM-only entry point ("onnxruntime-web/wasm"), which
 * loads exactly two runtime files: ort-wasm-simd-threaded.mjs (loader) and
 * ort-wasm-simd-threaded.wasm (binary). Copying them into public/ort/ lets
 * src/lib/inference.js point ort.env.wasm.wasmPaths at "/ort/", so nothing
 * is fetched from a CDN and the service worker can precache them for
 * offline field use.
 *
 * Run manually with `npm run copy-ort`; it also runs automatically before
 * `npm run dev` and `npm run build` (predev/prebuild), so a fresh clone or
 * a Vercel build always ships matching runtime files for the pinned
 * onnxruntime-web version in package.json. public/ort/ is gitignored for
 * that reason — the ~15 MB binary is regenerated, not committed. */
import { copyFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = path.join(root, "node_modules", "onnxruntime-web", "dist");
const destDir = path.join(root, "public", "ort");
const FILES = ["ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"];

await mkdir(destDir, { recursive: true });
for (const file of FILES) {
  const from = path.join(srcDir, file);
  const to = path.join(destDir, file);
  try {
    await copyFile(from, to);
  } catch (err) {
    console.error(
      `copy-ort: could not copy ${file} from ${srcDir}. ` +
        `Is onnxruntime-web installed? Run "npm install" first. (${err.message})`
    );
    process.exit(1);
  }
  const { size } = await stat(to);
  console.log(`copy-ort: public/ort/${file} (${(size / 1024 / 1024).toFixed(2)} MB)`);
}
