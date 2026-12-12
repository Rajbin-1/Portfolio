import { useEffect, useRef, useState } from "react";
import { profile } from "./data";

export function Portrait() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLImageElement>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const base = baseRef.current;
    if (!stage || !canvas || !base) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || window.matchMedia("(hover: none)").matches) {
      canvas.style.display = "none";
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const brushRadius = 150;
    const decay = 0.015;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const mk = () => {
      const c = document.createElement("canvas");
      const cx = c.getContext("2d");
      return [c, cx] as const;
    };

    const [bwC, bwX] = mk();
    const [colC, colX] = mk();
    const [mask, mX] = mk();
    const [tmp, tX] = mk();
    if (!bwX || !colX || !mX || !tX) return;

    const img = new Image();

    let W = 1;
    let H = 1;
    let radius = brushRadius * dpr;
    const points: { x: number; y: number }[] = [];
    let last: { x: number; y: number } | null = null;
    let hovering = false;
    let idle = 999;
    let running = false;
    let showing = false;
    let disposed = false;

    function fitDraw(x: CanvasRenderingContext2D, filter: string) {
      x.clearRect(0, 0, W, H);
      if (!img.naturalWidth) return;
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      x.filter = filter;
      x.drawImage(img, (W - dw) / 2, (H - dh) * 0.25, dw, dh);
      x.filter = "none";
    }

    const drawLayers = () => {
      fitDraw(bwX, "grayscale(1) contrast(1.06)");
      fitDraw(colX, "none");
      if (hovering && last) {
        stamp(last.x, last.y);
        render();
        show();
      }
    };

    function measure() {
      if (!stage || !canvas) return;
      const r = stage.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width * dpr));
      H = Math.max(1, Math.round(r.height * dpr));
      for (const c of [canvas, bwC, colC, mask, tmp]) {
        c.width = W;
        c.height = H;
      }
      radius = brushRadius * dpr;
      drawLayers();
      if (!hovering) hide();
    }

    img.onload = drawLayers;
    img.src = profile.portraitSrc;
    if (img.complete && img.naturalWidth) drawLayers();

    function stamp(x: number, y: number) {
      if (!mX) return;
      const g = mX.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.6, "rgba(255,255,255,.88)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      mX.globalCompositeOperation = "source-over";
      mX.fillStyle = g;
      mX.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    function render() {
      if (!ctx || !tX) return;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(bwC, 0, 0);
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(mask, 0, 0);
      tX.globalCompositeOperation = "source-over";
      tX.clearRect(0, 0, W, H);
      tX.drawImage(colC, 0, 0);
      tX.globalCompositeOperation = "destination-in";
      tX.drawImage(mask, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(tmp, 0, 0);
      ctx.globalCompositeOperation = "source-over";
    }

    function show() {
      if (showing || !base) return;
      showing = true;
      render();
      base.style.visibility = "hidden";
    }

    function hide() {
      if (!base || !ctx || !mX) return;
      showing = false;
      base.style.visibility = "";
      ctx.clearRect(0, 0, W, H);
      mX.clearRect(0, 0, W, H);
    }

    function frame() {
      if (disposed || !mX) return;
      const drawing = points.length > 0;
      if (drawing || hovering) {
        idle = 0;
      } else {
        idle++;
      }
      if (!hovering && idle >= 120) {
        hide();
        running = false;
        return;
      }
      if (!hovering) {
        const fade = drawing ? decay : Math.min(decay + idle * 0.004, 0.45);
        mX.globalCompositeOperation = "destination-out";
        mX.fillStyle = `rgba(0,0,0,${fade})`;
        mX.fillRect(0, 0, W, H);
      } else if (last) {
        stamp(last.x, last.y);
      }
      if (drawing) {
        for (const p of points) stamp(p.x, p.y);
        points.length = 0;
      }
      render();
      show();
      requestAnimationFrame(frame);
    }

    const onMove = (e: PointerEvent) => {
      if (!img.naturalWidth || !stage) return;
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) * dpr;
      const y = (e.clientY - r.top) * dpr;
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      hovering = inside;

      if (x < -radius || y < -radius || x > W + radius || y > H + radius) {
        last = null;
        return;
      }
      if (last) {
        const dx = x - last.x;
        const dy = y - last.y;
        const dist = Math.hypot(dx, dy);
        const step = Math.max(radius * 0.3, 1);
        const n = Math.min(Math.ceil(dist / step), 60);
        for (let i = 1; i <= n; i++) {
          points.push({ x: last.x + (dx * i) / n, y: last.y + (dy * i) / n });
        }
      } else {
        points.push({ x, y });
      }
      last = { x, y };
      if (!running) {
        running = true;
        idle = 0;
        requestAnimationFrame(frame);
      }
    };

    const onLeave = () => {
      hovering = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave);
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    measure();

    return () => {
      disposed = true;
      window.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      ro.disconnect();
    };
  }, []);

  if (missing) {
    return (
      <div className="portrait flex items-center justify-center p-6 text-center">
        <div>
          <div className="text-base font-medium">{profile.name}</div>
          <div className="text-xs text-[var(--ink-2)] mt-1">{profile.role}</div>
        </div>
      </div>
    );
  }

  return (
    <div ref={stageRef} className="portrait">
      <img
        ref={baseRef}
        src={profile.portraitSrc}
        alt="Rajbin Karki portrait"
        referrerPolicy="no-referrer"
        onError={() => setMissing(true)}
      />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
