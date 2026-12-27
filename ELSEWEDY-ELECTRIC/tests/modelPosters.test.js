import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

for (const name of ["hero-dry", "hero-oil", "auth-oil", "auth-distribution", "auth-dry"]) {
  test(`${name} has a lightweight WebP preview`, () => {
    const data = readFileSync(new URL(`../public/models/${name}.webp`, import.meta.url));
    assert.equal(data.toString("ascii", 0, 4), "RIFF");
    assert.equal(data.toString("ascii", 8, 12), "WEBP");
    assert.ok(data.length > 1000 && data.length < 100_000);
  });
}
