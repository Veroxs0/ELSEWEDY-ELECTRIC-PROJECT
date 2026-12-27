import { useEffect, useRef } from "react";

function DataLandscape({ backdrop = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastPaint = 0;
    let visible = true;
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;

    const paint = (time = 0) => {
      if (!width || !height) return;
      const dark = document.documentElement.dataset.theme === "dark";
      const phase = motion.matches ? 0 : time * 0.00018;
      pointerX += (targetX - pointerX) * 0.08;
      pointerY += (targetY - pointerY) * 0.08;
      const rows = 30;
      const columns = width < 600 ? 36 : 72;
      const points = [];
      context.clearRect(0, 0, width, height);

      for (let row = 0; row <= rows; row += 1) {
        const depth = row / rows;
        const line = [];
        for (let col = 0; col <= columns; col += 1) {
          const u = (col / columns) * 2 - 1;
          const ridge = Math.sin(u * 5.5 + depth * 5 + phase + pointerX * 0.8) * 0.45
            + Math.cos(u * 9 - depth * 4 - phase * 0.7) * 0.25
            + Math.sin(u * 3 - depth * 7 + phase * 0.6) * 0.3;
          const peak = Math.exp(-Math.pow((u + 0.2 - Math.sin(phase * 0.3) * 0.12) * 3, 2))
            * Math.exp(-Math.pow((depth - 0.35) * 4, 2));
          const x = width / 2 + u * width * (0.32 + depth * 0.65) + pointerX * width * depth * 0.025;
          const y = height * ((backdrop ? 0.08 : 0.27) + Math.pow(depth, 1.55) * (backdrop ? 0.9 : 0.72))
            - height * (ridge * 0.12 + peak * 0.15) * (1 - depth * 0.45)
            + pointerY * height * depth * 0.025;
          line.push([x, y]);
        }
        points.push(line);
      }

      context.lineWidth = 0.8;
      for (let row = 0; row <= rows; row += 1) {
        const opacity = 0.09 + (row / rows) * 0.19;
        context.strokeStyle = dark ? `rgba(115, 162, 191, ${opacity})` : `rgba(65, 105, 137, ${opacity})`;
        context.beginPath();
        points[row].forEach(([x, y], col) => col ? context.lineTo(x, y) : context.moveTo(x, y));
        context.stroke();
      }
      context.strokeStyle = dark ? "rgba(115, 162, 191, .17)" : "rgba(65, 105, 137, .17)";
      context.beginPath();
      for (let col = 0; col <= columns; col += 1) {
        for (let row = 0; row <= rows; row += 1) {
          const [x, y] = points[row][col];
          if (row) context.lineTo(x, y);
          else context.moveTo(x, y);
        }
      }
      context.stroke();

      for (let i = 0; i < 16; i += 1) {
        const row = 4 + ((i * 7) % 24);
        const col = Math.floor(((i * 0.618 + phase * 0.025) % 1) * columns);
        const [x, y] = points[row][col];
        context.beginPath();
        context.fillStyle = dark ? "rgba(255, 83, 94, .75)" : "rgba(190, 29, 40, .65)";
        context.arc(x, y, 1.2 + (row / rows) * 1.1, 0, Math.PI * 2);
        context.fill();
      }
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    };
    const tick = (time) => {
      if (!visible || motion.matches) return;
      if (time - lastPaint >= 33) {
        paint(time);
        lastPaint = time;
      }
      frame = requestAnimationFrame(tick);
    };
    const resume = () => {
      cancelAnimationFrame(frame);
      paint();
      if (visible && !motion.matches) frame = requestAnimationFrame(tick);
    };
    const move = (event) => {
      if (!visible || motion.matches || event.pointerType !== "mouse") return;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      targetX = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
      targetY = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    };
    const resetPointer = () => { targetX = 0; targetY = 0; };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", resetPointer);
    window.addEventListener("blur", resetPointer);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    intersection.observe(canvas);
    const themeObserver = new MutationObserver(() => paint());
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    motion.addEventListener("change", resume);
    resize();
    resume();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
      themeObserver.disconnect();
      motion.removeEventListener("change", resume);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      window.removeEventListener("blur", resetPointer);
    };
  }, [backdrop]);

  return <canvas ref={canvasRef} className="data-landscape" aria-hidden="true" />;
}

export default DataLandscape;
