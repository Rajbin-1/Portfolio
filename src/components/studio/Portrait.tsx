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
    const noHover = window.matchMedia("(hover: none)").matches;
    if (reduced || noHover) {
      canvas.style.display = "none";
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sampleCanvas = document.createElement("canvas");
    const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!sampleCtx) return;

    const img = new Image();
    if (profile.portraitSrc.startsWith("http")) img.crossOrigin = "anonymous";

    let cssW = 1;
    let cssH = 1;
    let W = 1;
    let H = 1;
    let stepPx = 5;
    let count = 0;

    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let px = new Float32Array(0);
    let py = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let gray = new Uint8Array(0);
    let seed = new Float32Array(0);

    let hovering = false;
    let mx = -9999;
    let my = -9999;
    let mvx = 0;
    let mvy = 0;
    let running = false;
    let showingCanvas = false;
    let disposed = false;
    let clock = 0;
    let raf = 0;

    function showCanvas() {
      if (showingCanvas || !base) return;
      showingCanvas = true;
      base.style.visibility = "hidden";
    }

    function hideCanvas() {
      if (!base || !ctx) return;
      showingCanvas = false;
      base.style.visibility = "";
      ctx.clearRect(0, 0, W, H);
    }

    function buildParticles() {
      if (!img.naturalWidth || !sampleCtx || cssW < 8 || cssH < 8) return;

      const targetGrid = Math.max(4, Math.round(cssW / 84));
      stepPx = Math.max(4, targetGrid * dpr);

      const cols = Math.ceil(W / stepPx);
      const rows = Math.ceil(H / stepPx);

      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
      sampleCtx.clearRect(0, 0, cols, rows);

      const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      sampleCtx.filter = "grayscale(1) contrast(1.08)";
      sampleCtx.drawImage(img, (cols - dw) / 2, (rows - dh) * 0.5, dw, dh);
      sampleCtx.filter = "none";

      const data = sampleCtx.getImageData(0, 0, cols, rows).data;
      const total = cols * rows;

      ox = new Float32Array(total);
      oy = new Float32Array(total);
      px = new Float32Array(total);
      py = new Float32Array(total);
      vx = new Float32Array(total);
      vy = new Float32Array(total);
      gray = new Uint8Array(total);
      seed = new Float32Array(total);

      let n = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const a = data[idx + 3];
          if (a < 20) continue;
          const lum = data[idx];
          const x0 = c * stepPx;
          const y0 = r * stepPx;
          ox[n] = x0;
          oy[n] = y0;
          px[n] = x0;
          py[n] = y0;
          vx[n] = 0;
          vy[n] = 0;
          gray[n] = lum;
          seed[n] = ((c * 73856093) ^ (r * 19349663)) % 628 / 100;
          n++;
        }
      }
      count = n;
    }

    function measure() {
      if (!stage || !canvas) return;
      const r = stage.getBoundingClientRect();
      cssW = Math.max(1, r.width);
      cssH = Math.max(1, r.height);
      W = Math.max(1, Math.round(cssW * dpr));
      H = Math.max(1, Math.round(cssH * dpr));
      canvas.width = W;
      canvas.height = H;
      buildParticles();
      if (!hovering && !running) hideCanvas();
    }

    img.onload = buildParticles;
    img.src = profile.portraitSrc;
    if (img.complete && img.naturalWidth) buildParticles();

    function frame() {
      if (disposed || !ctx) return;
      clock += 0.04;

      ctx.clearRect(0, 0, W, H);

      const radius = Math.min(132 * dpr, W * 0.34);
      const radiusSq = radius * radius;
      const springK = 0.075;
      const damp = 0.85;
      let maxMotion = 0;

      for (let i = 0; i < count; i++) {
        const x0 = ox[i];
        const y0 = oy[i];
        let x = px[i];
        let y = py[i];
        let vx0 = vx[i];
        let vy0 = vy[i];

        if (hovering) {
          const dx = x - mx;
          const dy = y - my;
          const dSq = dx * dx + dy * dy;
          if (dSq < radiusSq) {
            const dist = Math.sqrt(dSq) || 1;
            const norm = 1 - dist / radius;
            const force = norm * norm;
            const nx = dx / dist;
            const ny = dy / dist;
            const sd = seed[i];
            const swirl = Math.sin(clock + sd) * 0.55;
            const push = (5.2 * dpr + Math.abs(mvx) * 0.14 + Math.abs(mvy) * 0.14) * force;

            vx0 += (nx - ny * swirl) * push + mvx * force * 0.18;
            vy0 += (ny + nx * swirl) * push + mvy * force * 0.18;
          }
        }

        vx0 = (vx0 + (x0 - x) * springK) * damp;
        vy0 = (vy0 + (y0 - y) * springK) * damp;
        x += vx0;
        y += vy0;

        px[i] = x;
        py[i] = y;
        vx[i] = vx0;
        vy[i] = vy0;

        const disp = Math.abs(x - x0) + Math.abs(y - y0);
        const speed = Math.abs(vx0) + Math.abs(vy0);
        if (disp + speed > maxMotion) maxMotion = disp + speed;

        const g = gray[i];
        if (disp < 0.8 * dpr) {
          ctx.fillStyle = `rgb(${g},${g},${g})`;
          const s = stepPx + 0.6;
          ctx.fillRect(x, y, s, s);
        } else {
          const t = Math.min(1, disp / (110 * dpr));
          const sz = Math.max(1.5 * dpr, stepPx * (1 - t * 0.45));
          const alpha = Math.max(0.28, 1 - t * 0.52);
          ctx.fillStyle = `rgba(${g},${g},${g},${alpha.toFixed(2)})`;
          ctx.fillRect(x, y, sz, sz);
        }
      }

      mvx *= 0.72;
      mvy *= 0.72;

      if (!hovering && maxMotion < 0.45 * dpr) {
        running = false;
        hideCanvas();
        return;
      }

      raf = requestAnimationFrame(frame);
    }

    const wake = () => {
      if (running || count === 0) return;
      running = true;
      showCanvas();
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !stage || count === 0) return;
      const r = stage.getBoundingClientRect();
      const inside =
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom;

      if (!inside) {
        hovering = false;
        return;
      }

      const nx = (e.clientX - r.left) * dpr;
      const ny = (e.clientY - r.top) * dpr;
      if (hovering) {
        mvx = Math.max(-24 * dpr, Math.min(24 * dpr, nx - mx));
        mvy = Math.max(-24 * dpr, Math.min(24 * dpr, ny - my));
      } else {
        mvx = 0;
        mvy = 0;
      }
      mx = nx;
      my = ny;
      hovering = true;
      wake();
    };

    const onLeave = () => {
      hovering = false;
      mvx = 0;
      mvy = 0;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave);
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    measure();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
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
        width={920}
        height={896}
        fetchPriority="high"
        decoding="async"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setMissing(true)}
      />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
