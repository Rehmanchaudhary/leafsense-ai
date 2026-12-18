// Landing imagery is tracked as base64 text (public/images/*.webp.b64) so it can
// travel through text-only tooling; decode to real .webp files before build/dev.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dir = join(process.cwd(), "public", "images");
for (const name of readdirSync(dir)) {
  if (!name.endsWith(".b64")) continue;
  const out = join(dir, name.slice(0, -4));
  writeFileSync(out, Buffer.from(readFileSync(join(dir, name), "utf8"), "base64"));
  console.log("decoded", name, "->", name.slice(0, -4));
}
