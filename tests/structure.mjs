import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const sections = JSON.parse(
  readFileSync("src/app/console/sections.json", "utf8"),
);
const routes = Object.values(sections).flat();
assert.equal(new Set(routes).size, routes.length, "Duplicate navigation entry");
const frame = readFileSync("src/app/console/frame.tsx", "utf8")
  .split("const catalog =")[1]
  .split("] as const")[0];
const ids = Array.from(frame.matchAll(/\[\s*"([\w-]+)",/g), (m) => m[1]);
assert.deepEqual(ids.sort(), routes.sort(), "Check workspace labels and icons");
for (const [section, slugs] of Object.entries(sections)) {
  const path = "src/app/(" + section.toLowerCase().replaceAll(" ", "-") + ")";
  assert.deepEqual(
    readdirSync(path, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort(),
    slugs.sort(),
    section,
  );
  for (const slug of slugs)
    assert.ok(existsSync(path + "/" + slug + "/page.tsx"), slug);
}
console.log(routes.length + " workspace routes checked");
