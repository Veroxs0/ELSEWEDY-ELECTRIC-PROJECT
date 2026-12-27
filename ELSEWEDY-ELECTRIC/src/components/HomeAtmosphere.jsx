import { useEffect, useRef } from "react";
import DataLandscape from "./DataLandscape";

const contours = Array.from({ length: 30 }, (_, index) => {
  const radius = 70 + index * 13;
  const points = Array.from({ length: 121 }, (_, step) => {
    const angle = (step / 120) * Math.PI * 2;
    const ripple = 1 + 0.055 * Math.sin(angle * 5 + index * 0.12)
      + 0.035 * Math.cos(angle * 9 - index * 0.09);
    const x = 1190 + Math.cos(angle) * radius * 1.65 * ripple;
    const y = 565 + Math.sin(angle) * radius * 0.72 * ripple;
    return `${step ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return points.join(" ") + " Z";
});

function HomeAtmosphere() {
  const layerRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let x = 0;
    let y = 0;

    const update = () => {
      layer.style.setProperty("--pointer-x", `${x}px`);
      layer.style.setProperty("--pointer-y", `${y}px`);
      layer.classList.add("has-pointer-glow");
      frame = 0;
    };
    const move = (event) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const hide = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      layer.classList.remove("has-pointer-glow");
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    reducedMotion.addEventListener("change", hide);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      reducedMotion.removeEventListener("change", hide);
    };
  }, []);

  return (
    <div className="home-atmosphere" ref={layerRef} aria-hidden="true">
      <DataLandscape backdrop />
      <svg className="home-contours" viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice">
        {contours.map((path, index) => <path key={index} d={path} />)}
      </svg>
      <div className="home-pointer-glow" />
    </div>
  );
}

export default HomeAtmosphere;
