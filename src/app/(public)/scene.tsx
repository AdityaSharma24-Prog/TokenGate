"use client";
import { useEffect, useRef } from "react";
export default function Scene({
  paused,
  globe = false,
  lane = 1,
}: {
  paused: boolean;
  globe?: boolean;
  lane?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext("2d");
    if (!c) return;
    let land: number[][] = [];
    let disposed = false;
    if (globe)
      Promise.all([
        import("topojson-client"),
        import("world-atlas/land-110m.json"),
      ])
        .then(([topo, map]) => {
          if (disposed) return;
          const geom = topo.mesh(
            map.default as unknown as Parameters<typeof topo.mesh>[0],
          );
          land = geom.coordinates
            .flat()
            .filter((_, i) => i % 2 === 0)
            .map(([a, b]) => [(a * Math.PI) / 180, (b * Math.PI) / 180]);
          start();
        })
        .catch(() => {});
    let frame = 0,
      t = 0,
      x = 0,
      y = 0,
      visible = false,
      last = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x = (e.clientX - r.left) / r.width - 0.5;
      y = (e.clientY - r.top) / r.height - 0.5;
      if (paused) draw(0);
    };
    function draw(now: number) {
      if (!visible || document.hidden) return;
      const ctx = c!;
      cancelAnimationFrame(frame);
      if (!paused && visible && !document.hidden)
        frame = requestAnimationFrame(draw);
      if (now && now - last < 50) return;
      if (!paused) t += Math.min(50, now - last) / 1000;
      last = now;
      const s = (Math.min(devicePixelRatio, 1.7) * el.clientWidth) / 600;
      if (!s) return;
      if (el.width !== Math.round(s * 600)) {
        el.width = Math.round(s * 600);
        el.height = Math.round(s * 520);
      }
      ctx.setTransform(s, 0, 0, s, 300 * s, 260 * s);
      ctx.clearRect(-300, -260, 600, 520);
      const tau = Math.PI * 2;
      function dot(a: number, b: number, r: number, color: string) {
        ctx.beginPath();
        ctx.arc(a, b, r, 0, tau);
        ctx.fillStyle = color;
        ctx.fill();
      }
      if (globe) {
        const halo = ctx.createRadialGradient(-55, -60, 15, 0, 0, 211);
        halo.addColorStop(0, "#38317a");
        halo.addColorStop(0.85, "#100e2e");
        halo.addColorStop(0.96, "#573799");
        halo.addColorStop(1, "#22153f00");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 211, 0, tau);
        ctx.fill();
        for (const [lng, lat] of land) {
          const a = lng + t * 0.16 + x * 4,
            r = Math.cos(lat),
            z = r * Math.cos(a);
          if (z > 0)
            dot(
              201 * r * Math.sin(a),
              -201 * Math.sin(lat),
              0.8 + z * 0.58,
              "#aeceff",
            );
        }
        for (let i = 0; i < 2300; i++) {
          const h = 1 - i / 1150,
            r = Math.sqrt(1 - h * h),
            a = i * 2.39996 + t * 0.16 + x * 3,
            z = r * Math.cos(a);
          dot(
            201 * r * Math.sin(a),
            201 * h,
            0.65 + z * 0.32,
            z > 0 ? "#8e82cb80" : "transparent",
          );
        }
        for (let i = 0; i < 5; i++) {
          ctx.save();
          ctx.rotate(i * 0.61);
          ctx.strokeStyle = "#9684fc80";
          ctx.beginPath();
          ctx.ellipse(0, 0, 245, 83, 0, 0, tau);
          ctx.stroke();
          dot(245 * Math.cos(t + i), 83 * Math.sin(t + i), 4, "#83edff");
          ctx.restore();
        }
        return;
      }
      for (let i = 0; i < 165; i++)
        dot(
          286 * Math.sin(i * 45),
          ((((i * 327 - t * 11) % 500) + 500) % 500) - 250,
          1 + Math.sin(i + t) * 0.7,
          "#c2baff77",
        );
      ctx.translate(x * 16, y * 16);
      const angle = 0.77 + x * 0.48 + 0.055 * Math.sin(t * 0.7),
        tilt = 0.46 + y * 0.22;
      function project(a: number, b: number, h: number) {
        return [
          a * Math.cos(angle) - b * Math.sin(angle),
          (a * Math.sin(angle) + b * Math.cos(angle)) * tilt + h,
        ] as const;
      }
      for (let i = -6; i <= 6; i++) {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.scale(side, 1);
          ctx.translate(0, i * 13);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(165, 0, 176, i * 13, 300, i * 13);
          ctx.strokeStyle = "#63529370";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.setLineDash([12, 430]);
          ctx.lineDashOffset = side * t * 85 + i * 67;
          ctx.strokeStyle = (i + 6) % 3 === lane ? "#c5caff" : "#916aff";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      }
      for (let j = 0; j < 4; j++) {
        const h = 76 - j * 53 + Math.sin(t * 1.6 + j * 0.7) * 6;
        const path = (level: number) => {
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const p = project(
              k === 0 || k === 3 ? -119 : 119,
              k < 2 ? -119 : 119,
              level,
            );
            ctx.lineTo(p[0], p[1]);
          }
          ctx.closePath();
        };
        ctx.lineJoin = "round";
        for (let n = 17; n >= 0; n--) {
          path(h + n);
          ctx.fillStyle =
            n === 0 ? "#332267" : n === 16 ? "#f2ebff" : "#211651";
          ctx.fill();
          ctx.strokeStyle = n === 16 ? "#af80ff" : "#6243ba";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        const g = ctx.createLinearGradient(-140, h - 50, 130, h + 60);
        g.addColorStop(0, "#9774fb");
        g.addColorStop(0.43, "#352273");
        g.addColorStop(0.7, "#5232be");
        g.addColorStop(1, "#b5abff");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.shadowBlur = 22;
        ctx.shadowColor = "#9965ff";
        ctx.strokeStyle = "#e0d6ff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.save();
        ctx.clip();
        for (let i = -12; i <= 12; i++) {
          ctx.beginPath();
          const a = project(i * 10, -120, h),
            b = project(i * 10, 120, h);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.strokeStyle = "#ffffff12";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
        if (j === 3) {
          ctx.save();
          ctx.translate(0, h);
          ctx.scale(1, 0.62);
          ctx.shadowColor = "#eee";
          ctx.shadowBlur = 12;
          ctx.lineWidth = 9;
          ctx.strokeStyle = "white";
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(-48, -22 + i * 24);
            ctx.lineTo(0, 2 + i * 24);
            ctx.lineTo(48, -22 + i * 24);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
    const start = () => draw(performance.now());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(el);
    window.addEventListener("resize", start);
    document.addEventListener("visibilitychange", start);
    el.addEventListener("pointermove", move);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("resize", start);
      document.removeEventListener("visibilitychange", start);
      el.removeEventListener("pointermove", move);
    };
  }, [paused, globe, lane]);
  return (
    <canvas
      ref={ref}
      width="600"
      height="520"
      aria-label={
        globe
          ? "Illustrative network globe"
          : "Interactive floating gateway layers"
      }
      role="img"
    />
  );
}
