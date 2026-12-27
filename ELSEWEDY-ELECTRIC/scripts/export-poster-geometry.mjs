import * as THREE from "three";
import { writeFileSync } from "node:fs";
import { createAuthTransformer } from "../src/components/authTransformerModels.js";
import { createTransformer, disposeTransformer } from "../src/components/transformerModel.js";

// Export the same geometry and initial camera pose used by the live viewers.
const variants = ["hero-dry", "hero-oil", "auth-oil", "auth-distribution", "auth-dry"];
const target = process.argv[2];
if (!target) throw new Error("Provide a temporary output directory");
for (const variant of variants) {
  const auth = variant.startsWith("auth-");
  const model = variant === "hero-oil" ? createTransformer({ articulated: true })
    : createAuthTransformer(variant.endsWith("dry") ? "dry" : variant.endsWith("distribution") ? "distribution" : "oil");
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  const radius = bounds.getBoundingSphere(new THREE.Sphere()).radius;
  const fov = auth ? 36 : 38;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const distance = radius / Math.sin(THREE.MathUtils.degToRad(fov / 2)) * (auth ? 1.02 : 0.96);
  camera.position.copy(center).addScaledVector(new THREE.Vector3(8.7, 4.45, 9.8).normalize(), distance);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const triangles = [];
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const normal = new THREE.Vector3(), edge = new THREE.Vector3(), eye = new THREE.Vector3();
  const light = new THREE.Vector3(7, 11, 8).normalize();
  const fill = new THREE.Vector3(-8, 5, -6).normalize();
  model.traverse((object) => {
    if (!object.isMesh || Array.isArray(object.material)) return;
    const geometry = object.geometry;
    const positions = geometry.getAttribute("position");
    const index = geometry.index;
    const count = index ? index.count : positions.count;
    const color = object.material.color;
    if (!color) return;
    for (let i = 0; i + 2 < count; i += 3) {
      for (let j = 0; j < 3; j++) {
        p[j].fromBufferAttribute(positions, index ? index.getX(i + j) : i + j).applyMatrix4(object.matrixWorld);
      }
      normal.subVectors(p[1], p[0]).cross(edge.subVectors(p[2], p[0])).normalize();
      eye.subVectors(camera.position, p[0]).normalize();
      if (normal.dot(eye) <= 0) continue;
      const lighting = 0.48 + 0.55 * Math.max(0, normal.dot(light)) + 0.24 * Math.max(0, normal.dot(fill));
      const rgb = color.clone().multiplyScalar(lighting).convertLinearToSRGB();
      const channels = [rgb.r, rgb.g, rgb.b].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255));
      const projected = p.map((v) => v.clone().project(camera));
      const depth = projected.reduce((sum, v) => sum + v.z, 0) / 3;
      triangles.push([depth, channels, projected.map((v) => [v.x, v.y, v.z])]);
    }
  });
  writeFileSync(`${target}/${variant}.json`, JSON.stringify(triangles));
  disposeTransformer(model);
}
