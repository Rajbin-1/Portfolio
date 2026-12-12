import { useEffect, useRef } from "react";
import { click } from "./sound";

type Pt = { x: number; y: number; px: number; py: number; w: number };

const N = 26;
const G = 4600;
const STEP = 1 / 120;
const ITER = 16;

interface PullCordProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

export function PullCord({ theme, onToggleTheme }: PullCordProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const hitRef = useRef<HTMLButtonElement>(null);
  const lightsRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef(() => {});

  useEffect(() => {
    toggleRef.current = () => {
      const goingDark = theme !== "dark";
      click("cord");
      const el = lightsRef.current;
      if (el) {
        el.classList.remove("is-off", "is-on");
        void el.offsetWidth;
        el.classList.add(goingDark ? "is-off" : "is-on");
      }
      window.setTimeout(() => onToggleTheme(), goingDark ? 250 : 0);
    };
  }, [theme, onToggleTheme]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = cvRef.current;
    const hit = hitRef.current;
    if (!wrap || !cv || !hit) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dpr = 1;
    let W = 300;
    let H = 500;
    let L = 220;
    let EXT_MAX = 46;
    let HIDDEN = 70;
    let seg = 10;
    let ax = 200;
    let thick = 3.2;
    let knobS = 1;
    const pts: Pt[] = [];
    let ext = 0;
    let extV = 0;
    let armed = true;
    let grab = -1;
    let grabOff = { x: 0, y: 0 };
    let target: { x: number; y: number } | null = null;
    let ptr: { x: number; y: number } | null = null;
    let ptrPrev: { x: number; y: number } | null = null;
    let downAt = 0;
    let moved = 0;
    let downPos = { x: 0, y: 0 };
    let acc = 0;
    let lastT = 0;
    let t = 0;
    let dropped = false;
    let live = false;
    let disposed = false;
    let shadow = 0.2;
    const timers: number[] = [];

    const readShadow = () => {
      shadow = parseFloat(getComputedStyle(root).getPropertyValue("--cord-shadow")) || 0.2;
    };
    readShadow();

    function layout() {
      if (!wrap || !cv) return;
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let offset: number;
      if (vw >= 1024) {
        offset = 4.25 * rem;
        L = Math.min(270, Math.max(190, vh * 0.3));
        EXT_MAX = 72;
        thick = 3.7;
        knobS = 1.3;
      } else if (vw >= 640) {
        offset = 5.9 * rem;
        L = Math.min(220, Math.max(160, vh * 0.2));
        EXT_MAX = 62;
        thick = 3.4;
        knobS = 1.2;
      } else {
        offset = 5.7 * rem;
        L = 70;
        EXT_MAX = 54;
        thick = 3.1;
        knobS = 1.1;
      }

      HIDDEN = EXT_MAX + 18;
      W = Math.min(vw, 340);
      H = Math.round(L + EXT_MAX + 170);
      wrap.style.height = H + "px";
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);

      const ck = document.querySelector(".header .clock");
      if (ck instanceof HTMLElement && ck.offsetWidth) {
        offset = vw >= 1200 ? Math.max(1.2 * rem, vw - ck.getBoundingClientRect().right - 1.4 * rem) : 2.4 * rem;
      }
      const newAx = W - offset;
      seg = (L + HIDDEN) / N;

      if (!pts.length) {
        for (let i = 0; i <= N; i++) {
          const x = newAx;
          const y = -HIDDEN + i * seg;
          pts.push({ x, y, px: x, py: y, w: i === 0 ? 0 : i === N ? 0.28 : 1 });
        }
      } else {
        const dx = newAx - ax;
        for (const p of pts) {
          p.x += dx;
          p.px += dx;
        }
      }
      ax = newAx;
    }

    function step(dt: number) {
      if (!dropped) return;
      t += dt;
      if (grab < 0) {
        const K = 760;
        const C = 21;
        extV += (-K * ext - C * extV) * dt;
        ext += extV * dt;
      }
      if (ext > EXT_MAX * 0.8 && armed && live) {
        armed = false;
        toggleRef.current();
        try {
          navigator.vibrate?.(12);
        } catch {
          // ignore
        }
      }
      if (ext < EXT_MAX * 0.22) armed = true;

      const a = pts[0];
      a.x = a.px = ax;
      a.y = a.py = -HIDDEN + ext;

      const wind = reduced ? 0 : Math.sin(t * 0.63) * 16 + Math.sin(t * 1.71 + 1.3) * 7;
      const damp = grab >= 0 ? 0.992 : 0.9875;

      for (let i = 1; i <= N; i++) {
        if (i === grab) continue;
        const p = pts[i];
        const vx = (p.x - p.px) * damp;
        const vy = (p.y - p.py) * damp;
        p.px = p.x;
        p.py = p.y;
        p.x += vx + wind * dt * dt * (i / N);
        p.y += vy + G * dt * dt;
      }

      if (grab >= 0 && target) {
        const g = pts[grab];
        g.px = g.x;
        g.py = g.y;
        g.x = target.x;
        g.y = target.y;
      }

      for (let k = 0; k < ITER; k++) {
        for (let i = 0; i < N; i++) {
          const p1 = pts[i];
          const p2 = pts[i + 1];
          const w1 = i === grab ? 0 : p1.w;
          const w2 = i + 1 === grab ? 0 : p2.w;
          const sw = w1 + w2;
          if (!sw) continue;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const d = Math.hypot(dx, dy) || 1e-6;
          const diff = (d - seg) / d / sw;
          p1.x += dx * diff * w1;
          p1.y += dy * diff * w1;
          p2.x -= dx * diff * w2;
          p2.y -= dy * diff * w2;
        }
      }

      for (let i = 1; i <= N; i++) {
        const p = pts[i];
        if (p.x < 14) p.x = 14;
        else if (p.x > W - 14) p.x = W - 14;
        if (p.y > H - 46) p.y = H - 46;
      }
    }

    function updateDrag() {
      if (grab < 0 || !ptr) return;
      let tx = ptr.x - grabOff.x;
      let ty = ptr.y - grabOff.y;
      const bx = ax;
      const by = -HIDDEN;
      const reach = grab * seg;
      const dx = tx - bx;
      const dy = ty - by;
      const d = Math.hypot(dx, dy) || 1e-6;
      let need = d - reach;

      if (need > EXT_MAX) {
        const over = need - EXT_MAX;
        const allowed = reach + EXT_MAX + (over * 0.14) / (1 + over / 160);
        tx = bx + (dx / d) * allowed;
        ty = by + (dy / d) * allowed;
        need = EXT_MAX;
      }

      const prevExt = ext;
      ext += (Math.max(0, need) - ext) * 0.55;
      extV = (ext - prevExt) * 60;
      target = { x: Math.max(14, Math.min(W - 14, tx)), y: Math.min(H - 46, ty) };
    }

    const local = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    function startDrag(e: PointerEvent, idx: number) {
      wake();
      grab = idx;
      const p = local(e);
      const g = pts[idx];
      grabOff = { x: p.x - g.x, y: p.y - g.y };
      ptr = ptrPrev = p;
      target = { x: g.x, y: g.y };
      downAt = performance.now();
      downPos = p;
      moved = 0;
      wrap?.classList.add("dragging");
      window.addEventListener("pointermove", onDragMove, { passive: false });
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);
    }

    function onDragMove(e: PointerEvent) {
      if (grab < 0) return;
      e.preventDefault();
      ptrPrev = ptr;
      ptr = local(e);
      moved = Math.max(moved, Math.hypot(ptr.x - downPos.x, ptr.y - downPos.y));
    }

    function endDrag() {
      if (grab < 0) return;
      const g = pts[grab];
      if (ptr && ptrPrev) {
        g.px = g.x - (ptr.x - ptrPrev.x) * 0.5;
        g.py = g.y - (ptr.y - ptrPrev.y) * 0.5;
      }
      const tap = moved < 6 && performance.now() - downAt < 300;
      grab = -1;
      target = ptr = ptrPrev = null;
      wrap?.classList.remove("dragging");
      removeDragListeners();
      if (tap) tug();
    }

    function removeDragListeners() {
      window.removeEventListener("pointermove", onDragMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
    }

    function tug() {
      wake();
      extV = EXT_MAX * 44;
      pts[N].px = pts[N].x + 1.5;
    }

    const onHitDown = (e: PointerEvent) => {
      if (!dropped || !hit) return;
      e.preventDefault();
      try {
        hit.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      startDrag(e, N);
    };

    const onHitKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        tug();
      }
    };

    const onHitClick = (e: MouseEvent) => e.preventDefault();

    const onDocDown = (e: PointerEvent) => {
      if (!dropped || e.pointerType !== "mouse" || e.button !== 0 || grab >= 0 || e.target === hit) return;
      const p = local(e);
      if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) return;
      let best = -1;
      let bd = 11;
      for (let i = 2; i <= N; i++) {
        if (pts[i].y < 0) continue;
        const d = Math.hypot(pts[i].x - p.x, pts[i].y - p.y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      if (best > 0) {
        e.preventDefault();
        startDrag(e, best);
      }
    };

    let brush: { x: number; y: number } | null = null;
    const onBrush = (e: PointerEvent) => {
      if (grab >= 0 || e.pointerType !== "mouse") return;
      const p = local(e);
      if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) {
        brush = null;
        return;
      }
      if (brush) {
        wake();
        const vx = p.x - brush.x;
        const vy = p.y - brush.y;
        for (let i = 2; i <= N; i++) {
          const q = pts[i];
          const d = Math.hypot(q.x - p.x, q.y - p.y);
          if (d < 16) {
            const f = (1 - d / 16) * 0.35;
            q.x += vx * f;
            q.y += vy * f * 0.5;
          }
        }
      }
      brush = p;
    };

    function pathThrough(c: CanvasRenderingContext2D, ps: Pt[]) {
      c.beginPath();
      c.moveTo(ps[0].x, ps[0].y);
      for (let i = 1; i < ps.length - 1; i++) {
        const mx = (ps[i].x + ps[i + 1].x) / 2;
        const my = (ps[i].y + ps[i + 1].y) / 2;
        c.quadraticCurveTo(ps[i].x, ps[i].y, mx, my);
      }
      const l = ps[ps.length - 1];
      c.lineTo(l.x, l.y);
    }

    function samples(ps: Pt[], spacing: number) {
      const out: { x: number; y: number; tx: number; ty: number }[] = [];
      let carry = 0;
      for (let i = 0; i < ps.length - 1; i++) {
        const a = ps[i];
        const b = ps[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1e-6;
        let s = carry;
        while (s < len) {
          out.push({ x: a.x + (dx * s) / len, y: a.y + (dy * s) / len, tx: dx / len, ty: dy / len });
          s += spacing;
        }
        carry = s - len;
      }
      return out;
    }

    function knobPath(c: CanvasRenderingContext2D) {
      c.beginPath();
      c.moveTo(-3.1, 6.2);
      c.bezierCurveTo(-3.6, 10.5, -9.6, 13.5, -9.6, 22.5);
      c.bezierCurveTo(-9.6, 30.5, -5.4, 35, 0, 35);
      c.bezierCurveTo(5.4, 35, 9.6, 30.5, 9.6, 22.5);
      c.bezierCurveTo(9.6, 13.5, 3.6, 10.5, 3.1, 6.2);
      c.closePath();
    }

    function drawKnob(c: CanvasRenderingContext2D, x: number, y: number, ang: number, shadowOnly: boolean) {
      c.save();
      c.translate(x, y);
      c.rotate(ang - Math.PI / 2);
      c.scale(knobS, knobS);
      if (shadowOnly) {
        knobPath(c);
        c.fill();
        c.fillRect(-3.4, -0.5, 6.8, 7.5);
        c.restore();
        return;
      }

      // Brass ferrule
      c.fillStyle = "#c9a24f";
      c.beginPath();
      c.roundRect(-3.5, -0.6, 7, 7.6, 1.2);
      c.fill();
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.fillRect(-3.5, 2.6, 7, 0.7);
      c.fillRect(-3.5, 4.4, 7, 0.6);

      // Turned walnut body
      knobPath(c);
      c.fillStyle = "#5c3720";
      c.fill();
      c.strokeStyle = "#361e10";
      c.lineWidth = 0.7;
      c.stroke();

      c.fillStyle = "rgba(255,240,220,0.28)";
      c.beginPath();
      c.ellipse(-4.4, 20.5, 1.1, 5.2, -0.08, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    function draw() {
      if (!ctx || !hit) return;
      const c = ctx;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      const last = pts[N];
      const prev = pts[N - 1];
      const ang = Math.atan2(last.y - prev.y, last.x - prev.x);

      c.save();
      c.translate(7, 11);
      c.filter = "blur(3px)";
      c.strokeStyle = `rgba(0,0,0,${shadow * 0.8})`;
      c.lineWidth = thick + 1;
      c.lineCap = "round";
      pathThrough(c, pts);
      c.stroke();
      c.fillStyle = `rgba(0,0,0,${shadow})`;
      drawKnob(c, last.x, last.y, ang, true);
      c.restore();

      c.lineCap = "round";
      c.lineJoin = "round";
      pathThrough(c, pts);
      c.strokeStyle = "#6f6455";
      c.lineWidth = thick + 1.3;
      c.stroke();
      c.strokeStyle = "#d6ccba";
      c.lineWidth = thick;
      c.stroke();

      const sm = samples(pts, thick * 1.05);
      c.lineWidth = Math.max(0.6, thick * 0.24);
      c.strokeStyle = "rgba(96,82,64,.55)";
      c.beginPath();
      for (const q of sm) {
        if (q.y < -2) continue;
        const nx = -q.ty;
        const ny = q.tx;
        const h = thick * 0.5;
        c.moveTo(q.x - nx * h - q.tx * h * 0.7, q.y - ny * h - q.ty * h * 0.7);
        c.lineTo(q.x + nx * h + q.tx * h * 0.7, q.y + ny * h + q.ty * h * 0.7);
      }
      c.stroke();

      c.save();
      c.translate(-thick * 0.2, -thick * 0.05);
      pathThrough(c, pts);
      c.strokeStyle = "rgba(255,252,244,.55)";
      c.lineWidth = thick * 0.28;
      c.stroke();
      c.restore();

      drawKnob(c, last.x, last.y, ang, false);

      const kx = last.x + Math.cos(ang) * 20 * knobS;
      const ky = last.y + Math.sin(ang) * 20 * knobS;
      hit.style.transform = `translate(${kx}px, ${ky}px)`;
    }

    let sleeping = false;
    let still = 0;
    let touchedAt = 0;
    let raf = 0;

    function wake() {
      still = 0;
      touchedAt = performance.now();
      if (!sleeping || disposed) return;
      sleeping = false;
      lastT = 0;
      acc = 0;
      raf = requestAnimationFrame(loop);
    }

    function loop(now: number) {
      if (disposed) return;
      if (!lastT) lastT = now;
      const dt = Math.min((now - lastT) / 1000, 1 / 20);
      lastT = now;
      updateDrag();
      acc += dt;
      while (acc >= STEP) {
        step(STEP);
        acc -= STEP;
      }
      if (dropped && live && grab < 0 && now - touchedAt > 2500) {
        for (const q of pts) {
          q.px += (q.x - q.px) * 0.06;
          q.py += (q.y - q.py) * 0.06;
        }
      }
      draw();
      let motion = Math.abs(extV) + Math.abs(ext);
      for (const q of pts) motion = Math.max(motion, Math.abs(q.x - q.px) + Math.abs(q.y - q.py));
      if (dropped && live && grab < 0 && motion < 0.06) {
        if (++still > 30) {
          for (const q of pts) {
            q.px = q.x;
            q.py = q.y;
          }
          sleeping = true;
          return;
        }
      } else {
        still = 0;
      }
      raf = requestAnimationFrame(loop);
    }

    layout();
    pts.forEach((p, i) => {
      p.y = p.py = -HIDDEN - i * seg * 0.98;
      p.x = p.px = ax + Math.sin(i * 0.5) * 1.5;
    });

    const drop = () => {
      if (dropped) return;
      dropped = true;
      for (const p of pts) p.px = p.x - 0.45;
      timers.push(window.setTimeout(() => (live = true), 900));
      wake();
    };

    const onIntro = () => timers.push(window.setTimeout(drop, 650));
    if (root.dataset.ready) drop();
    else window.addEventListener("intro:ready", onIntro, { once: true });

    let resizeT = 0;
    const onResize = () => {
      wake();
      window.clearTimeout(resizeT);
      resizeT = window.setTimeout(() => {
        layout();
        wake();
      }, 100);
    };

    const mo = new MutationObserver(() => {
      readShadow();
      wake();
    });
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });

    hit.addEventListener("pointerdown", onHitDown);
    hit.addEventListener("keydown", onHitKey);
    hit.addEventListener("click", onHitClick);
    document.addEventListener("pointerdown", onDocDown);
    window.addEventListener("pointermove", onBrush, { passive: true });
    window.addEventListener("resize", onResize);
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      timers.forEach(window.clearTimeout);
      window.clearTimeout(resizeT);
      mo.disconnect();
      removeDragListeners();
      hit.removeEventListener("pointerdown", onHitDown);
      hit.removeEventListener("keydown", onHitKey);
      hit.removeEventListener("click", onHitClick);
      document.removeEventListener("pointerdown", onDocDown);
      window.removeEventListener("pointermove", onBrush);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("intro:ready", onIntro);
    };
  }, []);

  return (
    <>
      <div ref={wrapRef} className="cord">
        <canvas ref={cvRef} className="cord-cv" aria-hidden="true" />
        <button
          ref={hitRef}
          type="button"
          className="cord-hit"
          role="switch"
          aria-checked={theme === "dark"}
          aria-label="Dark mode (pull the cord)"
        />
      </div>
      <div ref={lightsRef} className="lights" aria-hidden="true" />
    </>
  );
}
