import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createTransformer, disposeTransformer } from "./transformerModel";
import { createAuthTransformer } from "./authTransformerModels";

function TransformerHeroViewer({ explodable = false, dry = false, floating = false, onReady }) {
  const canvasHost = useRef(null);
  const rotatingRef = useRef(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const explodedRef = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = canvasHost.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setFailed(true));
      return undefined;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const model = dry ? createAuthTransformer("dry") : createTransformer({ articulated: explodable });
    scene.add(model);
    const bounds = new THREE.Box3().setFromObject(model);
    const restCenter = bounds.getCenter(new THREE.Vector3());
    const restRadius = bounds.getBoundingSphere(new THREE.Sphere()).radius;
    const center = restCenter.clone();
    let expandedCenter = restCenter.clone();
    let expandedRadius = restRadius;
    if (explodable) {
      for (const part of model.children) part.position.copy(part.userData.explodeOffset);
      const expandedBounds = new THREE.Box3().setFromObject(model);
      expandedCenter = expandedBounds.getCenter(new THREE.Vector3());
      expandedRadius = expandedBounds.getBoundingSphere(new THREE.Sphere()).radius;
      for (const part of model.children) part.position.set(0, 0, 0);
    }
    const fitFor = (radius, aspect) => {
      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);
      return radius / Math.sin(Math.min(verticalHalfFov, horizontalHalfFov)) * (floating ? 0.96 : 1.06);
    };
    const direction = new THREE.Vector3(8.7, 4.45, 9.8).normalize();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Interactive 3D transformer. Drag or use arrow keys to rotate. Use plus and minus to zoom.");
    if (explodable) canvas.setAttribute("aria-label", "Interactive 3D transformer. Drag or use arrow keys to rotate, plus and minus to zoom, and Enter to explode or assemble.");
    canvas.setAttribute("role", "img");
    host.appendChild(canvas);

    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(center);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = rotatingRef.current;
    controls.autoRotateSpeed = explodable ? 0.3 : 0.8;
    controls.minDistance = restRadius * 1.3;

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: 0.15 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = floating ? -0.55 : -0.12;
    if (floating) ground.material.opacity = 0.08;
    ground.receiveShadow = true;
    scene.add(ground);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9baabd, 2));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(7, 11, 8).multiplyScalar(explodable ? 2 : 1);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const shadowExtent = explodable ? 16 : 8;
    Object.assign(key.shadow.camera, {
      left: -shadowExtent, right: shadowExtent,
      top: shadowExtent, bottom: -shadowExtent, far: explodable ? 65 : 40,
    });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0002;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdcecff, 1.25);
    fill.position.set(-8, 5, -6);
    scene.add(fill);

    let fitDistance = 0;
    let progress = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerTarget = new THREE.Vector2();
    const pointerPose = new THREE.Vector2();
    const onScenePointer = (event) => {
      if (!floating || !visible || reducedMotion.matches || event.pointerType !== "mouse") return;
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerTarget.set(
        THREE.MathUtils.clamp((event.clientX - rect.left - rect.width / 2) / (rect.width / 2), -1, 1),
        THREE.MathUtils.clamp((event.clientY - rect.top - rect.height / 2) / (rect.height / 2), -1, 1),
      );
    };
    const resetPointer = () => {
      pointerTarget.set(0, 0);
    };
    if (floating) {
      window.addEventListener("pointermove", onScenePointer, { passive: true });
      document.documentElement.addEventListener("pointerleave", resetPointer);
      window.addEventListener("blur", resetPointer);
    }
    const toggleExplode = () => {
      if (!explodable) return;
      explodedRef.current = !explodedRef.current;
    };
    let dirty = true;
    let frame = 0;
    let lastTime = 0;
    let visible = true;
    let disposed = false;
    let announcedReady = false;

    const markDirty = () => { dirty = true; };
    controls.addEventListener("change", markDirty);
    const reset = () => {
      controls.target.copy(center);
      camera.position.copy(center).addScaledVector(direction, fitDistance);
      controls.update();
      markDirty();
    };

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = host;
      if (!width || !height) return;
      const previousFit = fitDistance;
      const aspect = width / height;
      fitDistance = fitFor(THREE.MathUtils.lerp(restRadius, expandedRadius, progress), aspect);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      controls.maxDistance = fitDistance * 2.4;
      if (previousFit) {
        const offset = camera.position.clone().sub(controls.target);
        offset.multiplyScalar(fitDistance / previousFit);
        camera.position.copy(controls.target).add(offset);
        controls.update();
      } else {
        reset();
      }
      renderer.setSize(width, height);
      markDirty();
    };

    const animate = (time) => {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
      lastTime = time;
      if (floating && !reducedMotion.matches) {
        const nextPose = reducedMotion.matches ? pointerTarget.set(0, 0) : pointerTarget;
        pointerPose.lerp(nextPose, 1 - Math.exp(-5 * delta));
        model.position.y = reducedMotion.matches ? 0 : restRadius * 0.045 * (1 + Math.sin(time * 0.0018));
        model.rotation.x = pointerPose.y * 0.07;
        model.rotation.y = pointerPose.x * 0.16;
        dirty = true;
      }
      const target = explodedRef.current ? 1 : 0;
      if (explodable && Math.abs(target - progress) > 0.0005) {
        progress = reducedMotion.matches
          ? target
          : THREE.MathUtils.lerp(progress, target, 1 - Math.exp(-5 * delta));
        if (Math.abs(target - progress) <= 0.0005) progress = target;
        for (const part of model.children) {
          part.position.copy(part.userData.explodeOffset).multiplyScalar(progress);
        }
        const nextCenter = restCenter.clone().lerp(expandedCenter, progress);
        const nextRadius = THREE.MathUtils.lerp(restRadius, expandedRadius, progress);
        const nextFit = fitFor(nextRadius, camera.aspect);
        const offset = camera.position.clone().sub(controls.target);
        if (fitDistance) offset.multiplyScalar(nextFit / fitDistance);
        center.copy(nextCenter);
        controls.target.copy(center);
        camera.position.copy(center).add(offset);
        fitDistance = nextFit;
        controls.minDistance = nextRadius * 1.3;
        controls.maxDistance = fitDistance * 2.4;
        renderer.shadowMap.needsUpdate = true;
        dirty = true;
      }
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

    let press = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (event) => {
      if (!explodable || !event.isPrimary || event.button !== 0) {
        press = null;
        return;
      }
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false };
    };
    const onPointerMove = (event) => {
      if (press && event.pointerId === press.id &&
          Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) {
        press.dragged = true;
      }
    };
    const onPointerUp = (event) => {
      if (!press || event.pointerId !== press.id) return;
      const click = !press.dragged && Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 6;
      press = null;
      if (!click) return;
      const rect = canvas.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObject(model, true).length) toggleExplode();
    };
    const onPointerCancel = () => { press = null; };
    const onKeyDown = (event) => {
      if (explodable && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        if (!event.repeat) toggleExplode();
        return;
      }
      const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
      if (![...arrows, "+", "=", "-", "Home"].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Home") {
        reset();
        return;
      }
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
      setFailed(true);
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("webglcontextlost", onContextLost);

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
      window.removeEventListener("pointermove", onScenePointer);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      window.removeEventListener("blur", resetPointer);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      controls.removeEventListener("change", markDirty);
      controls.dispose();
      disposeTransformer(model);
      ground.geometry.dispose();
      ground.material.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [failed, explodable, dry, floating, onReady]);

  if (failed) {
    return <div className="hero-3d-status" role="status">3D view unavailable</div>;
  }

  return (
    <div className={`hero-3d-viewer${floating ? " is-floating" : ""}`}>
      <div className="hero-3d-canvas" ref={canvasHost} />
    </div>
  );
}

export default TransformerHeroViewer;
