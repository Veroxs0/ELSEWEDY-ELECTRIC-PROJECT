import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createAuthTransformer } from "../src/components/authTransformerModels.js";
import { disposeTransformer } from "../src/components/transformerModel.js";

for (const variant of ["oil", "dry", "distribution"]) {
  test(`${variant} transformer has finite geometry and movable parts`, () => {
    const model = createAuthTransformer(variant);
    try {
      const bounds = new THREE.Box3().setFromObject(model);
      assert.equal(bounds.isEmpty(), false);
      const size = bounds.getSize(new THREE.Vector3());
      assert.ok([size.x, size.y, size.z].every((n) => Number.isFinite(n) && n > 0));
      const parts = model.children.filter((part) => part.userData.explodeOffset?.isVector3);
      assert.ok(parts.length > 1);
      const movable = parts.filter((part) => part.userData.explodeOffset.lengthSq() > 0);
      assert.ok(movable.length > 0);
      for (const part of movable) part.position.copy(part.userData.explodeOffset);
      const expanded = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      assert.ok(expanded.length() > size.length());
      for (const part of movable) part.position.set(0, 0, 0);
      const restored = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      assert.ok(restored.distanceTo(size) < 0.0001);
    } finally {
      disposeTransformer(model);
    }
  });
}
