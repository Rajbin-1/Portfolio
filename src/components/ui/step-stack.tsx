"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type Step = {
  content: ReactNode;
  label: string;
  tint?: string;
  tintInk?: string;
};

type Props = {
  steps: Step[];
  marquee?: string;
  length?: number;
  aspect?: number;
  radius?: number;
  tint?: string;
  tintInk?: string;
  curl?: number;
  bounce?: number;
  children?: ReactNode;
  marqueeClassName?: string;
  className?: string;
  id?: string;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function StepStack({
  steps,
  marquee = "Builds",
  length = 3.2,
  aspect = 1.0,
  radius = 24,
  tint = "#1f2e52",
  tintInk = "#fafafa",
  bounce = 0.25,
  children,
  marqueeClassName = "",
  className = "",
  id,
}: Props) {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const settings = useRef({ aspect, bounce, tint });
  const tintsRef = useRef<string[]>([]);
  tintsRef.current = steps.map((s) => s.tint || tint);

  useEffect(() => {
    settings.current = { aspect, bounce, tint };
  });

  useEffect(() => {
    const sec = section.current;
    const pane = panel.current;
    if (!sec || !pane) return;

    const els = [...pane.querySelectorAll<HTMLDivElement>("[data-step]")].map((el) => ({
      el,
      dim: el.querySelector<HTMLElement>("[data-dim]"),
    }));
    const band = pane.querySelector<HTMLDivElement>("[data-band]");
    const unit = pane.querySelector<HTMLSpanElement>("[data-unit]");
    const deck = pane.querySelector<HTMLDivElement>("[data-deck]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = els.length;
    const spring = els.map(() => ({ x: reduced ? 1 : 0, v: 0 }));
    const lean = { x: 0, v: 0 };
    let raf = 0;
    let then = performance.now();
    let clock = 0;
    let P = -1;
    let lastP = 0;
    let W = 0;
    let H = 0;
    let size = { w: 0, h: 0 };
    let unitW = 1;
    let lastActiveTint = "";

    const FIRST = -0.12;
    const LAST = 0.84;
    const GAP = n > 1 ? (LAST - FIRST) / n : LAST - FIRST;
    const RISE = Math.min(0.11, GAP * 0.72);

    const layout = () => {
      W = pane.clientWidth;
      H = pane.clientHeight;
      const { aspect } = settings.current;
      const w =
        W < 640
          ? Math.min(W * 0.86, 360, ((H - 96) * 0.78) / aspect)
          : Math.min(Math.max(W * 0.44, 480), 640, ((H - 96) * 0.84) / aspect);
      size = { w, h: w * aspect };
      els.forEach(({ el }) => {
        el.style.width = `${w}px`;
        el.style.height = `${size.h}px`;
        el.style.margin = `${-size.h / 2}px 0 0 ${-w / 2}px`;
      });
      unitW = unit?.offsetWidth || 1;
      if (deck) deck.style.perspective = `${Math.max(1000, W * 1.05)}px`;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - then) / 1000);
      then = now;
      clock += dt;
      const { bounce, tint: defaultTint } = settings.current;

      const rect = sec.getBoundingClientRect();
      const target = reduced ? 0.88 : clamp(-rect.top / Math.max(1, rect.height - H));
      P = P < 0 ? target : P + (target - P) * (1 - Math.exp(-dt * 14));
      const speed = (P - lastP) / Math.max(dt, 1e-3);
      lastP = P;

      const k = 150;
      const c = 2 * Math.sqrt(k) * (1 - bounce * 0.35);
      const sub = Math.max(1, Math.ceil(dt / 0.008));

      for (let i = 0; i < n; i++) {
        const goal = reduced ? 1 : clamp((P - FIRST - i * GAP) / RISE);
        const s = spring[i];
        for (let q = 0; q < sub; q++) {
          const h = dt / sub;
          s.v += (k * (goal - s.x) - c * s.v) * h;
          s.x += s.v * h;
        }
      }

      const leanGoal = reduced ? 0 : clamp(speed * 14, -1, 1);
      for (let q = 0; q < sub; q++) {
        const h = dt / sub;
        lean.v += (60 * (leanGoal - lean.x) - 2 * Math.sqrt(60) * 0.85 * lean.v) * h;
        lean.x += lean.v * h;
      }

      let topVisibleIdx = 0;
      for (let i = 0; i < n; i++) {
        const { el, dim } = els[i];
        const x = clamp(spring[i].x, -0.05, 1.06);
        const up = clamp(x);
        if (x > 0.08) topVisibleIdx = i;

        if (x <= 0.001 && !reduced) {
          if (el.style.display !== "none") el.style.display = "none";
          continue;
        }
        if (el.style.display !== "") el.style.display = "";

        let over = 0;
        for (let j = i + 1; j < n; j++) over += clamp(spring[j].x);
        const back = over;

        const y = (1 - x) * (H * 0.56 + size.h * 0.65) - back * size.h * 0.062;
        const z = Math.sin(Math.PI * up) * 44 - back * 18;
        const rx = 20 * (1 - up) + lean.x * 5 * up;
        const rz = (i % 2 ? 1 : -1) * 4.5 * (1 - up) ** 1.4;
        const scale = (0.92 + 0.08 * up) * (1 - back * 0.042);

        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = clamp(up * 2.4).toFixed(3);
        if (dim) dim.style.opacity = Math.min(0.42, back * 0.12).toFixed(3);
      }

      const activeTint = tintsRef.current[topVisibleIdx] || defaultTint;
      if (activeTint !== lastActiveTint) {
        lastActiveTint = activeTint;
        pane.style.setProperty("--active-tint", activeTint);
      }

      if (band) {
        const bx = -(((P * W * 2.2 + clock * 22) % unitW) + unitW);
        band.style.transform = `translate3d(${bx.toFixed(1)}px, 0, 0)`;
      }

      if (visible && !reduced) raf = requestAnimationFrame(frame);
      else running = false;
    };

    let running = false;
    let visible = true;
    let disposed = false;
    const wake = () => {
      if (disposed || running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const scrollParent = pane.closest(".roomv") as HTMLElement | null;
    const onScroll = () => wake();
    scrollParent?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    // Mobile single-card-per-swipe controller inside .roomv so strong swipes don't fling past all cards
    let swipeIndex = 0;
    let scrollTweenRaf = 0;
    let touchActive = false;
    let touchAxis: "none" | "x" | "y" = "none";
    let touchStartX = 0;
    let touchStartY = 0;
    let touchSwiped = false;

    const getStepScrollTop = (idx: number) => {
      if (!scrollParent) return 0;
      const maxParent = Math.max(0, scrollParent.scrollHeight - scrollParent.clientHeight);
      if (idx >= n) return maxParent;
      const maxSec = Math.max(1, sec.offsetHeight - H);
      const pTarget = idx === 0 ? 0 : clamp(FIRST + idx * GAP + RISE + 0.015, 0, 0.96);
      return Math.min(maxParent, Math.max(0, sec.offsetTop + pTarget * maxSec));
    };

    const syncSwipeIndexFromScroll = () => {
      if (!scrollParent) return 0;
      const maxParent = Math.max(0, scrollParent.scrollHeight - scrollParent.clientHeight);
      if (scrollParent.scrollTop >= maxParent - 48) return n;
      const maxSec = Math.max(1, sec.offsetHeight - H);
      const pNow = clamp((scrollParent.scrollTop - sec.offsetTop) / maxSec);
      let best = 0;
      for (let i = 0; i < n; i++) {
        if (pNow >= FIRST + i * GAP + RISE * 0.5) best = i;
      }
      return best;
    };

    const animateScrollTo = (targetTop: number) => {
      if (!scrollParent) return;
      cancelAnimationFrame(scrollTweenRaf);
      const startTop = scrollParent.scrollTop;
      const delta = targetTop - startTop;
      if (Math.abs(delta) < 1) {
        scrollParent.scrollTop = targetTop;
        wake();
        return;
      }
      const dur = reduced ? 1 : 360;
      const t0 = performance.now();
      const stepScroll = (now: number) => {
        if (disposed || !scrollParent) return;
        const t = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        scrollParent.scrollTop = startTop + delta * eased;
        wake();
        if (t < 1) scrollTweenRaf = requestAnimationFrame(stepScroll);
      };
      scrollTweenRaf = requestAnimationFrame(stepScroll);
    };

    const onRoomTouchStart = (e: TouchEvent) => {
      if (!scrollParent || e.touches.length !== 1) return;
      const t = e.touches[0];
      touchActive = true;
      touchAxis = "none";
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchSwiped = false;
      swipeIndex = syncSwipeIndexFromScroll();
    };

    const onRoomTouchMove = (e: TouchEvent) => {
      if (!touchActive || !scrollParent || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;

      if (touchAxis === "none") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        touchAxis = Math.abs(dy) >= Math.abs(dx) ? "y" : "x";
      }
      if (touchAxis !== "y") return;

      // Prevent native inertial fling so a strong swipe never skips multiple cards
      e.preventDefault();

      if (!touchSwiped && Math.abs(dy) >= 26) {
        touchSwiped = true;
        const dir = dy < 0 ? 1 : -1;
        swipeIndex = Math.max(0, Math.min(n, swipeIndex + dir));
        animateScrollTo(getStepScrollTop(swipeIndex));
      }
    };

    const onRoomTouchEnd = () => {
      touchActive = false;
      touchAxis = "none";
    };

    scrollParent?.addEventListener("touchstart", onRoomTouchStart, { passive: true });
    scrollParent?.addEventListener("touchmove", onRoomTouchMove, { passive: false });
    scrollParent?.addEventListener("touchend", onRoomTouchEnd, { passive: true });
    scrollParent?.addEventListener("touchcancel", onRoomTouchEnd, { passive: true });

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        wake();
      },
      { root: scrollParent ?? undefined, rootMargin: "100px" },
    );
    io.observe(sec);

    layout();
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(pane);
    document.fonts.ready.then(() => {
      if (disposed) return;
      layout();
      wake();
    });
    wake();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(scrollTweenRaf);
      scrollParent?.removeEventListener("scroll", onScroll);
      scrollParent?.removeEventListener("touchstart", onRoomTouchStart);
      scrollParent?.removeEventListener("touchmove", onRoomTouchMove);
      scrollParent?.removeEventListener("touchend", onRoomTouchEnd);
      scrollParent?.removeEventListener("touchcancel", onRoomTouchEnd);
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
      ro.disconnect();
    };
  }, [steps.length]);

  return (
    <section id={id} ref={section} className={`relative ${className}`} style={{ height: `calc(${length} * 100svh)` }}>
      <div
        ref={panel}
        className="sticky top-0 h-svh overflow-hidden"
        style={
          {
            "--tint": tint,
            "--tint-ink": tintInk,
            "--active-tint": steps[0]?.tint || tint,
            "--radius": `${radius}px`,
          } as CSSProperties
        }
      >
        {children}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden"
        >
          <div data-band className={`flex w-max whitespace-nowrap will-change-transform ${marqueeClassName}`}>
            {[0, 1, 2, 3, 4].map((u) => (
              <span key={u} data-unit={u === 0 ? "" : undefined} className="flex items-center mr-[0.55em]">
                {marquee}
              </span>
            ))}
          </div>
        </div>
        <div
          data-deck
          className="pointer-events-none absolute top-[52%] left-1/2 h-0 w-0"
          style={{ perspectiveOrigin: "0 0" }}
        >
          {steps.map((step, i) => (
            <div
              key={i}
              data-step
              className="pointer-events-auto absolute top-0 left-0 overflow-hidden shadow-[0_28px_60px_-24px_rgba(0,0,0,0.65)] will-change-transform"
              style={
                {
                  display: "none",
                  borderRadius: "var(--radius)",
                  transformOrigin: "50% 60%",
                } as CSSProperties
              }
            >
              <div className="relative h-full w-full">
                {step.content}
                <span
                  data-dim
                  className="pointer-events-none absolute inset-0 bg-[#09090b]"
                  style={{ opacity: 0, borderRadius: "var(--radius)" }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default StepStack;
