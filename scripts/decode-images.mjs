import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
for (const sub of ["images", "video"]) {
  const dir = join(process.cwd(), "public", sub);
  if (!existsSync(dir)) continue;
  const parts = readdirSync(dir).filter((n) => /^film\.part\d+\.b64$/.test(n)).sort();
  if (parts.length) {
    const joined = parts.map((n) => readFileSync(join(dir, n), "utf8")).join("");
    writeFileSync(join(dir, "leafsense-film.mp4"), Buffer.from(joined, "base64"));
  }
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".b64") || name.startsWith("film.part")) continue;
    writeFileSync(join(dir, name.slice(0, -4)), Buffer.from(readFileSync(join(dir, name), "utf8"), "base64"));
  }
}
