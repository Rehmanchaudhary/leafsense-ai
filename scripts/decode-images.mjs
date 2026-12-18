import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dir = join(process.cwd(), "public", "images");
for (const name of readdirSync(dir)) {
  if (!name.endsWith(".b64")) continue;
  writeFileSync(join(dir, name.slice(0, -4)), Buffer.from(readFileSync(join(dir, name), "utf8"), "base64"));
}
