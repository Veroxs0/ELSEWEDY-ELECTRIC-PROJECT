import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Geometry adapted from the supplied transformer viewer.
export function createTransformer({ articulated = false } = {}) {
  const edgeMaterial = new THREE.LineBasicMaterial({
    color: 0x526273, transparent: true, opacity: 0.22,
  });
  const materials = new Map();
  const mat = (color, metalness = 0.25, roughness = 0.42) => {
    const key = `${color}:${metalness}:${roughness}`;
    if (!materials.has(key)) {
      materials.set(key, new THREE.MeshStandardMaterial({ color, metalness, roughness }));
    }
    return materials.get(key);
  };

    const steel = mat(0x8998a7, 0.72, 0.3);
    const lightSteel = mat(0xc2cbd3, 0.68, 0.27);
    const darkSteel = mat(0x394958, 0.72, 0.32);
    const blue = mat(0x087bc8, 0.48, 0.28);
    const deepBlue = mat(0x07568f, 0.55, 0.3);
    const porcelain = mat(0x303a45, 0.18, 0.3);
    const black = mat(0x151d26, 0.25, 0.32);
    const copper = mat(0xb77842, 0.72, 0.28);
    const glass = new THREE.MeshStandardMaterial({ color: 0x8fc6dd, metalness: 0.35, roughness: 0.16, transparent: true, opacity: 0.82 });
    const white = mat(0xe9eef2, 0.35, 0.3);

    const transformer = new THREE.Group();
    function part(name, offset) {
      const group = new THREE.Group();
      group.name = name;
      group.userData.explodeOffset = new THREE.Vector3(...offset);
      transformer.add(group);
      return group;
    }
    const tank = part("Main tank", [0, 3.5, 0]);
    const base = part("Supporting structure", [0, 0, 0]);
    const core = part("Core and windings", [0, 0, 0]);
    const conservator = part("Conservator", [-1.9, 6.4, -0.5]);
    const bushings = part("Bushings", [1.8, 6.2, -0.5]);
    const cabinets = part("Control cabinets", [0, 1.1, 2.7]);
    const pipes = part("Pipework and instruments", [2.1, 3.0, 1.2]);

    function addBox(parent, size, position, material, rotation = [0, 0, 0], bevelEdges = false) {
      const geometry = new THREE.BoxGeometry(size[0], size[1], size[2]);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.rotation.set(...rotation);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      if (bevelEdges) {
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(geometry),
          edgeMaterial
        );
        edges.position.copy(mesh.position);
        edges.rotation.copy(mesh.rotation);
        parent.add(edges);
      }
      return mesh;
    }

    function addCylinder(parent, radiusTop, radiusBottom, height, position, material, rotation = [0, 0, 0], segments = 32) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
        material
      );
      mesh.position.set(...position);
      mesh.rotation.set(...rotation);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    function addPipe(points, radius = 0.035, material = lightSteel) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, radius, 10, false), material);
      mesh.castShadow = true;
      pipes.add(mesh);
      return mesh;
    }

    // Main tank and its reinforced base.
    addBox(tank, [4.25, 2.45, 2.35], [0, 1.72, 0], steel, [0, 0, 0], true);
    addBox(tank, [4.35, 0.18, 2.43], [0, 2.98, 0], lightSteel, [0, 0, 0], true);
    addBox(base, [3.9, 0.28, 2.12], [0, 0.39, 0], darkSteel);
    addBox(base, [4.8, 0.16, 0.22], [0, 0.19, -0.91], blue);
    addBox(base, [4.8, 0.16, 0.22], [0, 0.19, 0.91], blue);
    addBox(base, [0.22, 0.18, 1.95], [-1.85, 0.19, 0], deepBlue);
    addBox(base, [0.22, 0.18, 1.95], [1.85, 0.19, 0], deepBlue);

    // Feet and lifting brackets.
    for (const x of [-1.7, 1.7]) {
      for (const z of [-0.82, 0.82]) {
        addBox(base, [0.42, 0.22, 0.42], [x, 0.02, z], darkSteel);
        addCylinder(base, 0.11, 0.11, 0.05, [x, -0.08, z], black, [Math.PI / 2, 0, 0]);
      }
    }
    for (const x of [-1.95, 1.95]) {
      addBox(base, [0.14, 0.48, 0.16], [x, 2.65, -0.92], blue);
      addBox(base, [0.14, 0.48, 0.16], [x, 2.65, 0.92], blue);
    }

    // Radiator banks on the front and rear faces, with individual cooling fins.
    function makeRadiator(centerX, faceZ) {
      const bank = new THREE.Group();
      const side = Math.sign(centerX);
      const frontSide = Math.sign(faceZ);
      const radiator = part(`Radiator ${centerX}, ${faceZ}`, [side * 1.4, 0.1, frontSide * 2.1]);
      radiator.add(bank);
      bank.position.set(centerX, 1.63, faceZ);
      const front = Math.sign(faceZ);
      addBox(bank, [1.02, 1.92, 0.2], [0, 0, 0], darkSteel);
      for (let i = 0; i < 15; i++) {
        const x = -0.46 + i * 0.065;
        addBox(bank, [0.035, 1.76, 0.16], [x, 0, front * 0.13], lightSteel);
      }
      addBox(bank, [1.08, 0.09, 0.25], [0, 0.96, 0], blue);
      addBox(bank, [1.08, 0.09, 0.25], [0, -0.96, 0], blue);

      // Circular fan housings and five broad blades on each bank.
      for (const y of [-0.48, 0.42]) {
        const fan = new THREE.Group();
        fan.position.set(0, y, front * 0.235);
        const fanGroup = part(`Fan ${centerX}, ${faceZ}, ${y}`, [side * 1.4, 0.1, frontSide * 3.05]);
        fan.position.set(centerX, 1.63 + y, faceZ + front * 0.235);
        fanGroup.add(fan);
        const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 40), black);
        disk.rotation.x = Math.PI / 2;
        disk.castShadow = true;
        fan.add(disk);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 10, 48), lightSteel);
        fan.add(ring);
        for (let k = 0; k < 5; k++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.25, 0.025), steel);
          const angle = (k / 5) * Math.PI * 2;
          blade.position.set(Math.cos(angle) * 0.12, Math.sin(angle) * 0.12, 0.055);
          blade.rotation.z = angle + 0.35;
          fan.add(blade);
        }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.11, 24), lightSteel);
        hub.rotation.x = Math.PI / 2;
        hub.position.z = 0.075;
        fan.add(hub);
      }
    }
    makeRadiator(-1.55, 1.29);
    makeRadiator(1.55, 1.29);
    makeRadiator(-1.55, -1.29);
    makeRadiator(1.55, -1.29);

    // Side-mounted cooling panels, visible when the model is rotated.
    for (const side of [-1, 1]) {
      const panel = part(`Side radiator ${side}`, [side * 2.2, 0.1, 0]);
      addBox(panel, [0.22, 1.92, 1.45], [side * 2.23, 1.64, 0], darkSteel);
      for (let i = 0; i < 13; i++) {
        const z = -0.66 + i * 0.11;
        addBox(panel, [0.18, 1.78, 0.045], [side * 2.37, 1.64, z], lightSteel);
      }
      addBox(panel, [0.3, 0.1, 1.55], [side * 2.28, 2.61, 0], blue);
      addBox(panel, [0.3, 0.1, 1.55], [side * 2.28, 0.67, 0], blue);
    }

    // Top expansion tank: horizontal cylinder with end plates and support saddles.
    addBox(conservator, [1.55, 0.16, 0.42], [-0.78, 3.26, -0.05], blue);
    addCylinder(conservator, 0.43, 0.43, 2.35, [-0.78, 3.67, -0.05], glass, [0, 0, Math.PI / 2], 48);
    addCylinder(conservator, 0.45, 0.45, 0.08, [-1.99, 3.67, -0.05], lightSteel, [0, 0, Math.PI / 2], 48);
    addCylinder(conservator, 0.45, 0.45, 0.08, [0.43, 3.67, -0.05], lightSteel, [0, 0, Math.PI / 2], 48);
    addCylinder(conservator, 0.1, 0.1, 0.18, [-0.78, 4.12, -0.05], steel);
    addCylinder(conservator, 0.06, 0.06, 0.12, [-0.78, 4.27, -0.05], copper);
    addPipe([[-0.78, 3.25, -0.05], [-0.78, 3.18, -0.05], [-0.78, 3.08, -0.05], [-0.78, 2.98, -0.05]], 0.045, copper);

    // Three tall ribbed high-voltage bushings.
    function makeBushing(x, z, height = 1.28) {
      const baseY = 3.1;
      addCylinder(bushings, 0.24, 0.29, 0.16, [x, baseY + 0.08, z], darkSteel);
      addCylinder(bushings, 0.12, 0.15, height * 0.72, [x, baseY + 0.16 + height * 0.36, z], porcelain);
      const ribCount = 9;
      for (let i = 0; i < ribCount; i++) {
        const y = baseY + 0.22 + i * (height * 0.68 / ribCount);
        const radius = 0.23 - i * 0.003;
        addCylinder(bushings, radius, radius * 0.96, 0.065, [x, y, z], black, [0, 0, 0], 32);
      }
      addCylinder(bushings, 0.13, 0.13, 0.2, [x, baseY + 0.24 + height * 0.72, z], lightSteel);
      addCylinder(bushings, 0.055, 0.055, 0.28, [x, baseY + 0.42 + height * 0.72, z], copper);
      addCylinder(bushings, 0.09, 0.09, 0.055, [x, baseY + 0.57 + height * 0.72, z], lightSteel);
    }
    makeBushing(0.7, -0.35, 1.18);
    makeBushing(1.42, -0.35, 1.38);
    makeBushing(2.05, -0.35, 1.12);

    // Smaller bushings and terminal posts on the opposite top edge.
    for (const x of [-1.55, -0.95]) {
      addCylinder(bushings, 0.17, 0.2, 0.13, [x, 3.09, 0.62], darkSteel);
      addCylinder(bushings, 0.105, 0.13, 0.48, [x, 3.38, 0.62], porcelain);
      for (let i = 0; i < 4; i++) {
        addCylinder(bushings, 0.19 - i * 0.012, 0.19 - i * 0.012, 0.05, [x, 3.2 + i * 0.11, 0.62], black);
      }
      addCylinder(bushings, 0.045, 0.045, 0.2, [x, 3.73, 0.62], copper);
    }

    // Front control cabinets, doors, handles and indicator lamps (no labels).
    function makeCabinet(x, z, width, height) {
      const cabinet = new THREE.Group();
      cabinets.add(cabinet);
      cabinet.position.set(x, 0.95, z);
      addBox(cabinet, [width, height, 0.34], [0, 0, 0], lightSteel, [0, 0, 0], true);
      addBox(cabinet, [width - 0.12, height - 0.12, 0.035], [0, 0, 0.19], white);
      addBox(cabinet, [0.025, height - 0.2, 0.025], [width * 0.32, 0, 0.215], steel);
      addBox(cabinet, [0.035, 0.22, 0.035], [width * 0.36, -0.06, 0.24], darkSteel);
      for (let i = 0; i < 3; i++) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), [mat(0x16a56a, 0.1, 0.2), mat(0xe4b326, 0.1, 0.2), mat(0xd8473f, 0.1, 0.2)][i]);
        lamp.position.set(-width * 0.28 + i * 0.1, -height * 0.31, 0.24);
        cabinet.add(lamp);
      }
    }
    makeCabinet(-1.1, 1.48, 0.72, 1.08);
    makeCabinet(1.12, 1.48, 0.68, 0.95);

    // Pressure gauge, sight glass, and small valves.
    const gauge = new THREE.Group();
    pipes.add(gauge);
    gauge.position.set(-1.55, 2.1, 1.205);
    const gaugeFace = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 40), white);
    gaugeFace.rotation.x = Math.PI / 2;
    gauge.add(gaugeFace);
    const gaugeRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 40), darkSteel);
    gauge.add(gaugeRing);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.018), black);
    needle.position.set(0.025, 0.015, 0.055);
    needle.rotation.z = -0.55;
    gauge.add(needle);
    addCylinder(pipes, 0.065, 0.065, 0.16, [1.75, 2.72, 1.2], copper);
    addCylinder(pipes, 0.11, 0.11, 0.08, [1.75, 2.82, 1.2], darkSteel);

    // Pipework around the front and top edges.
    addPipe([[-1.8, 2.95, 0.82], [-1.8, 3.12, 0.82], [-1.55, 3.18, 0.82], [-1.25, 3.18, 0.82], [-1.1, 2.95, 0.82]], 0.035, lightSteel);
    addPipe([[0.2, 3.0, 0.94], [0.2, 3.18, 1.05], [0.55, 3.2, 1.05], [0.78, 3.0, 0.94]], 0.035, copper);
    addPipe([[1.8, 2.8, 0.2], [2.02, 2.75, 0.2], [2.12, 2.55, 0.2]], 0.04, lightSteel);
    addPipe([[-2.05, 0.58, 1.15], [-2.05, 0.48, 1.28], [-1.78, 0.48, 1.28], [-1.58, 0.58, 1.15]], 0.035, blue);

    // Bolt heads along the upper rim.
    for (const x of [-1.85, -1.35, -0.85, -0.35, 0.15, 0.65, 1.15, 1.65, 1.95]) {
      for (const z of [-1.08, 1.08]) {
        addCylinder(tank, 0.045, 0.045, 0.035, [x, 3.09, z], darkSteel, [Math.PI / 2, 0, 0], 6);
      }
    }



    // Laminated core and copper windings, enclosed by the tank in the assembled view.
    addBox(core, [3.45, 0.22, 0.72], [0, 0.72, 0], darkSteel);
    addBox(core, [3.45, 0.22, 0.72], [0, 2.65, 0], darkSteel);
    for (const x of [-1.12, 0, 1.12]) {
      addBox(core, [0.34, 1.85, 0.48], [x, 1.68, 0], steel);
      addCylinder(core, 0.46, 0.46, 1.35, [x, 1.68, 0], copper, [0, 0, 0], 40);
      for (let i = 0; i < 12; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 6, 40), mat(0x87522d, 0.65, 0.35));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, 1.04 + i * 0.115, 0);
        core.add(ring);
      }
    }

  // Batch by material within each movable assembly.
  transformer.updateMatrixWorld(true);
  const result = new THREE.Group();
  const sources = articulated ? transformer.children : [transformer];
  const sourceGeometries = new Set();
  for (const source of sources) {
    const batches = new Map();
    source.traverse((item) => {
      if (!item.isMesh && !item.isLineSegments) return;
      const key = item.material;
      if (!batches.has(key)) batches.set(key, { geometries: [], lines: item.isLineSegments });
      batches.get(key).geometries.push(item.geometry.clone().applyMatrix4(item.matrixWorld));
      sourceGeometries.add(item.geometry);
    });
    const destination = articulated ? new THREE.Group() : result;
    if (articulated) {
      destination.name = source.name;
      destination.userData.explodeOffset = source.userData.explodeOffset.clone();
      result.add(destination);
    }
    for (const [material, batch] of batches) {
      const geometry = mergeGeometries(batch.geometries);
      for (const piece of batch.geometries) piece.dispose();
      if (!geometry) throw new Error("Unable to combine transformer geometry");
      const object = batch.lines
        ? new THREE.LineSegments(geometry, material)
        : new THREE.Mesh(geometry, material);
      if (!batch.lines) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
      destination.add(object);
    }
  }
  for (const geometry of sourceGeometries) geometry.dispose();
  return result;
}

export function disposeTransformer(object) {
  const usedMaterials = new Set();
  object.traverse((part) => {
    if (part.geometry) part.geometry.dispose();
    if (part.material) usedMaterials.add(part.material);
  });
  for (const material of usedMaterials) material.dispose();
}
