import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createTransformer } from "./transformerModel.js";

export function createAuthTransformer(variant) {
  if (variant === "oil") return createTransformer({ articulated: true });

  const model = new THREE.Group();
  let activeParent = model;
  const part = (name, offset) => {
    const group = new THREE.Group();
    group.name = name;
    group.userData.explodeOffset = new THREE.Vector3(...offset);
    model.add(group);
    activeParent = group;
  };
  const steel = new THREE.MeshStandardMaterial({ color: 0x8799aa, metalness: 0.7, roughness: 0.3 });
  const light = new THREE.MeshStandardMaterial({ color: 0xc0cbd3, metalness: 0.6, roughness: 0.3 });
  const navy = new THREE.MeshStandardMaterial({ color: 0x166fa7, metalness: 0.5, roughness: 0.32 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x34414e, metalness: 0.65, roughness: 0.34 });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0x483a35, metalness: 0.12, roughness: 0.26 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb96e38, metalness: 0.75, roughness: 0.3 });
  const winding = new THREE.MeshStandardMaterial({ color: 0xb25e29, metalness: 0.58, roughness: 0.36 });

  const mesh = (geometry, material, x, y, z) => {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    activeParent.add(object);
    return object;
  };
  const box = (w, h, d, x, y, z, material, rounded = false) =>
    mesh(rounded ? new RoundedBoxGeometry(w, h, d, 2, 0.045) : new THREE.BoxGeometry(w, h, d), material, x, y, z);
  const cylinder = (top, bottom, h, x, y, z, material, segments = 32) =>
    mesh(new THREE.CylinderGeometry(top, bottom, h, segments), material, x, y, z);
  const ring = (radius, tube, x, y, z, material) => {
    const object = mesh(new THREE.TorusGeometry(radius, tube, 8, 48), material, x, y, z);
    object.rotation.x = Math.PI / 2;
    return object;
  };

  if (variant === "dry") {
    // Exposed three-phase core, laminated yokes and cast-resin windings.
    part("Base and supports", [0, 0, 0]);
    box(4.9, 0.18, 1.65, 0, 0.18, 0, navy, true);
    for (const x of [-1.65, 1.65]) box(0.3, 0.22, 1.9, x, 0.09, 0, dark);
    for (const x of [-2.05, 2.05]) box(0.12, 2.45, 0.18, x, 1.73, -0.3, navy);

    part("Laminated core", [0, 0, 0]);
    box(4.25, 0.32, 0.72, 0, 0.55, 0, dark, true);
    for (let i = 0; i < 5; i++) {
      box(4.14, 0.018, 0.735, 0, 0.42 + i * 0.06, 0, steel);
    }
    for (const x of [-1.35, 0, 1.35]) box(0.38, 2.1, 0.52, x, 1.72, 0, steel);

    part("Upper yoke", [0, 2.25, 0]);
    box(4.25, 0.32, 0.72, 0, 2.9, 0, dark, true);
    for (let i = 0; i < 5; i++) {
      box(4.14, 0.018, 0.735, 0, 2.77 + i * 0.06, 0, steel);
    }

    for (const x of [-1.35, 0, 1.35]) {
      part(`Winding ${x}`, [x * 1.1, 0.15, x === 0 ? 2.3 : 1.5]);
      cylinder(0.53, 0.53, 1.75, x, 1.72, 0, winding, 48);
      for (let i = 0; i < 17; i++) ring(0.53, 0.021, x, 0.9 + i * 0.102, 0, copper);
      cylinder(0.59, 0.59, 0.09, x, 0.86, 0, steel);
      cylinder(0.59, 0.59, 0.09, x, 2.58, 0, steel);
    }

    part("Terminals and connections", [0, 3.6, 0]);
    for (const x of [-1.35, 0, 1.35]) {
      cylinder(0.09, 0.09, 0.36, x, 3.18, 0, copper);
      cylinder(0.14, 0.14, 0.08, x, 3.05, 0, light, 6);
      const terminal = box(0.08, 0.08, 0.7, x, 3.15, 0.2, copper);
      terminal.rotation.y = 0.12;
    }
    box(0.55, 0.55, 0.25, 1.9, 1.2, 0.65, light, true);

  } else {
    // Compact distribution tank with corrugated walls and ceramic terminals.
    part("Tank", [0, 2.5, 0]);
    box(3.6, 2.15, 2.1, 0, 1.45, 0, steel, true);
    box(3.78, 0.14, 2.24, 0, 2.57, 0, light, true);
    box(3.45, 0.2, 1.95, 0, 0.35, 0, navy, true);
    for (const x of [-1.3, 1.3]) box(0.26, 0.22, 2.3, x, 0.13, 0, dark);
    part("Radiator panels", [-2.2, 0.3, 1.5]);
    for (let i = 0; i < 29; i++) {
      const x = -1.65 + i * 0.118;
      for (const side of [-1, 1]) box(0.046, 1.78, 0.21, x, 1.46, side * 1.08, light);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 13; i++) box(0.2, 1.75, 0.045, side * 1.83, 1.46, -0.88 + i * 0.145, steel);
    }
    part("Terminals", [0.8, 3.4, 0]);
    for (const x of [-1.15, 0, 1.15]) {
      cylinder(0.22, 0.25, 0.11, x, 2.69, 0, dark);
      cylinder(0.12, 0.15, 0.75, x, 3.08, 0, ceramic);
      for (let i = 0; i < 7; i++) cylinder(0.2, 0.2, 0.055, x, 2.8 + i * 0.09, 0, ceramic);
      cylinder(0.065, 0.065, 0.22, x, 3.5, 0, copper);
    }
    cylinder(0.13, 0.13, 0.16, 1.55, 2.72, -0.72, light, 8);
    part("Fittings", [1.8, 1.4, -1.3]);
    for (const x of [-1.65, -0.82, 0, 0.82, 1.65]) {
      for (const z of [-0.96, 0.96]) cylinder(0.045, 0.045, 0.05, x, 2.67, z, dark, 6);
    }
  }
  return model;
}

