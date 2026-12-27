import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createAuthTransformer } from "./authTransformerModels";
import { disposeTransformer } from "./transformerModel";

function AuthTransformerCanvas({ variant, onReady }) {
  const hostRef = useRef(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      queueMicrotask(() => setUnavailable(true));
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "button");
    canvas.setAttribute("aria-label", "Toggle transformer assembly. Drag or use arrow keys to rotate.");
    canvas.setAttribute("aria-pressed", "false");
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    const model = createAuthTransformer(variant);
    scene.add(model);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const radius = bounds.getBoundingSphere(new THREE.Sphere()).radius;
    const expandedBounds = new THREE.Box3();
    for (const part of model.children) part.position.copy(part.userData.explodeOffset);
    expandedBounds.setFromObject(model);
    const expandedCenter = expandedBounds.getCenter(new THREE.Vector3());
    const expandedRadius = expandedBounds.getBoundingSphere(new THREE.Sphere()).radius;
    for (const part of model.children) part.position.set(0, 0, 0);
    const restCenter = center.clone();
    const direction = new THREE.Vector3(8.7, 4.45, 9.8).normalize();
    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(center);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = false;
    controls.minDistance = radius * 1.3;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ opacity: 0.24 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = bounds.min.y - 0.025;
    floor.receiveShadow = true;
    scene.add(floor);
    scene.add(new THREE.HemisphereLight(0xe9f4ff, 0x71849c, 2.4));
    const key = new THREE.DirectionalLight(0xffffff, 3.5);
    key.position.set(7, 11, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 40 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0002;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x79c8ff, 2);
    rim.position.set(-7, 5, -6);
    scene.add(rim);

    let fit = 0;
    let dirty = true;
    let visible = true;
    let frame = 0;
    let lastTime = 0;
    let disposed = false;
    let announcedReady = false;
    let exploded = false;
    let progress = 0;
    let press = null;
    let lastShadow = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerTarget = new THREE.Vector2();
    const pointerPose = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const hitPoint = new THREE.Vector2();
    const toggleAssembly = () => {
      exploded = !exploded;
      canvas.setAttribute("aria-pressed", String(exploded));
      dirty = true;
    };
    const moveScene = (event) => {
      if (!visible || motion.matches || event.pointerType !== "mouse" || press) return;
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerTarget.set(
        THREE.MathUtils.clamp((event.clientX - rect.left - rect.width / 2) / (rect.width / 2), -1, 1),
        THREE.MathUtils.clamp((event.clientY - rect.top - rect.height / 2) / (rect.height / 2), -1, 1),
      );
    };
    const resetPointer = () => { pointerTarget.set(0, 0); };
    const onPointerDown = (event) => {
      if (event.isPrimary && event.button === 0) press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event) => {
      if (!press || press.id !== event.pointerId) return;
      const click = Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 6;
      press = null;
      if (!click) return;
      const rect = canvas.getBoundingClientRect();
      hitPoint.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(hitPoint, camera);
      if (raycaster.intersectObject(model, true).length) toggleAssembly();
    };
    const onPointerCancel = () => { press = null; };
    const markDirty = () => { dirty = true; };
    controls.addEventListener("change", markDirty);
    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
      const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
      const nextFit = radius / Math.sin(Math.min(vertical, horizontal)) * 1.02;
      if (fit) {
        const offset = camera.position.clone().sub(controls.target).multiplyScalar(nextFit / fit);
        camera.position.copy(controls.target).add(offset);
      } else {
        camera.position.copy(center).addScaledVector(direction, nextFit);
      }
      fit = nextFit;
      controls.maxDistance = fit * 2.2;
      camera.updateProjectionMatrix();
      controls.update();
      renderer.setSize(width, height, false);
      dirty = true;
    };
    const animate = (time) => {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
      lastTime = time;
      const target = exploded ? 1 : 0;
      if (Math.abs(target - progress) > 0.0005) {
        const next = motion.matches ? target : THREE.MathUtils.lerp(progress, target, 1 - Math.exp(-5 * delta));
        progress = Math.abs(target - next) < 0.0005 ? target : next;
        for (const part of model.children) part.position.copy(part.userData.explodeOffset).multiplyScalar(progress);
        const nextCenter = restCenter.clone().lerp(expandedCenter, progress);
        const nextRadius = THREE.MathUtils.lerp(radius, expandedRadius, progress);
        const nextFit = nextRadius / Math.sin(Math.min(
          THREE.MathUtils.degToRad(camera.fov / 2),
          Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect),
        )) * 1.02;
        const offset = camera.position.clone().sub(controls.target).multiplyScalar(nextFit / (fit || nextFit));
        center.copy(nextCenter);
        controls.target.copy(center);
        camera.position.copy(center).add(offset);
        fit = nextFit;
        controls.minDistance = nextRadius * 1.3;
        controls.maxDistance = fit * 2.2;
        dirty = true;
      }
      const previousX = pointerPose.x;
      const previousY = pointerPose.y;
      pointerPose.lerp(motion.matches ? new THREE.Vector2() : pointerTarget, 1 - Math.exp(-5 * delta));
      if (Math.abs(pointerPose.x - previousX) + Math.abs(pointerPose.y - previousY) > 0.0001) {
        model.rotation.y = pointerPose.x * 0.45;
        model.rotation.x = pointerPose.y * 0.12;
        dirty = true;
      }
      if (dirty && time - lastShadow > 65) {
        renderer.shadowMap.needsUpdate = true;
        lastShadow = time;
      }
      lastTime = time;
      const changed = controls.update(delta);
      if (dirty || changed || controls.autoRotate) {
        renderer.render(scene, camera);
        if (!announcedReady) {
          announcedReady = true;
          onReady?.(true);
        }
        dirty = false;
      }
      frame = requestAnimationFrame(animate);
    };
    const syncAnimation = () => {
      if (visible && !document.hidden && !frame && !disposed) {
        lastTime = 0;
        frame = requestAnimationFrame(animate);
      } else if ((!visible || document.hidden) && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (!event.repeat) toggleAssembly();
        return;
      }
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "=", "-"].includes(event.key)) return;
      event.preventDefault();
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      if (event.key === "ArrowLeft") spherical.theta -= 0.14;
      if (event.key === "ArrowRight") spherical.theta += 0.14;
      if (event.key === "ArrowUp") spherical.phi -= 0.14;
      if (event.key === "ArrowDown") spherical.phi += 0.14;
      if (event.key === "+" || event.key === "=") spherical.radius *= 0.9;
      if (event.key === "-") spherical.radius *= 1.1;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi, 0.02, controls.maxPolarAngle);
      spherical.radius = THREE.MathUtils.clamp(spherical.radius, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(offset.setFromSpherical(spherical));
      controls.update();
      markDirty();
    };
    const onContextLost = (event) => {
      event.preventDefault();
      onReady?.(false);
      setUnavailable(true);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("pointermove", moveScene, { passive: true });
    document.documentElement.addEventListener("pointerleave", resetPointer);
    window.addEventListener("blur", resetPointer);
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);
    if (!resizeObserver) window.addEventListener("resize", resize);
    const intersectionObserver = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncAnimation();
      })
      : null;
    intersectionObserver?.observe(host);
    document.addEventListener("visibilitychange", syncAnimation);
    resize();
    syncAnimation();

    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", syncAnimation);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("pointermove", moveScene);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      window.removeEventListener("blur", resetPointer);
      controls.removeEventListener("change", markDirty);
      controls.dispose();
      disposeTransformer(model);
      floor.geometry.dispose();
      floor.material.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [variant, onReady]);

  return (
    <div className="auth-transformer-viewport">
      <div
        className="auth-transformer-canvas"
        ref={hostRef}
        role="region"
        aria-label={`${variant} transformer 3D viewer`}
      >
        {unavailable && <span className="auth-transformer-unavailable">3D preview unavailable</span>}
      </div>

    </div>
  );
}

export default AuthTransformerCanvas;
