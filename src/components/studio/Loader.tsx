import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";

const pills = [
  { label: "Rajbin Karki", c: "#1F1C1C", t: "#E8E4E0" },
  { label: "Local Systems", c: "#24324F", t: "#E8E4E0" },
  { label: "Offline & Transit", c: "#3D2C3A", t: "#E8E4E0" },
  { label: "Web & Product", c: "#5F7461", t: "#F3EEEC" },
  { label: "Voice & Social", c: "#8B4A33", t: "#F3EEEC" },
  { label: "Kathmandu · Nepal", c: "#C4B0B0", t: "#1A1818" },
];

const FILL = 2100;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function Loader() {
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);

  useEffect(() => {
    lenisRef.current = lenis;
    if (!gone) lenis?.stop();
  }, [lenis, gone]);

  useEffect(() => {
    const root = rootRef.current;
    const num = numRef.current;
    if (!root || !num) return;

    const pillEls = [...root.querySelectorAll<HTMLElement>(".ld-pill")];
    const timers: number[] = [];
    let raf = 0;
    let done = false;

    const ready = () => {
      if (document.documentElement.dataset.ready) return;
      document.documentElement.dataset.ready = "1";
      window.dispatchEvent(new Event("intro:ready"));
    };

    const bailOut = () => {
      if (done) return;
      done = true;
      ready();
      lenisRef.current?.start();
      setGone(true);
    };
    timers.push(window.setTimeout(bailOut, 9000));

    let loaded = 0.55;
    document.fonts?.ready.then(() => {
      loaded = Math.max(loaded, 0.85);
    });
    const onLoad = () => {
      loaded = 1;
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    timers.push(window.setTimeout(onLoad, 5000));

    const paint = (p: number) => {
      root.style.setProperty("--p", p.toFixed(3));
      pillEls.forEach((el, k) => el.classList.toggle("on", p >= k / 6 + 0.02 || p >= 1));
    };

    const finish = () => {
      root.classList.add("out");
      timers.push(window.setTimeout(ready, 340));
      timers.push(window.setTimeout(bailOut, 1550));
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      num.textContent = "100";
      paint(1);
      timers.push(window.setTimeout(finish, 500));
    } else {
      let t0: number | null = null;
      let shown = 0;
      const tick = (now: number) => {
        if (t0 === null) t0 = now;
        const want = Math.min(ease(Math.min(1, (now - t0) / FILL)), loaded);
        shown += (want - shown) * 0.15;
        if (want - shown < 0.002) shown = want;
        paint(shown);
        num.textContent = String(Math.round(shown * 100)).padStart(3, "0");
        if (shown < 1) raf = requestAnimationFrame(tick);
        else timers.push(window.setTimeout(finish, 700));
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(window.clearTimeout);
      window.removeEventListener("load", onLoad);
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={rootRef} className="loader" aria-hidden="true">
      <div className="ld-bg" />
      <div className="ld-stack">
        {pills.map((p, k) => (
          <div
            key={p.label}
            className="ld-pill"
            style={{ "--k": k, "--c": p.c, "--t": p.t, "--dir": k % 2 ? -1 : 1 } as React.CSSProperties}
          >
            <span>{p.label}</span>
          </div>
        ))}
      </div>
      <div className="ld-hud">
        <div className="ld-top">
          <span>
            <b>Rajbin Karki</b> · Portfolio
          </span>
          <span>Python · JavaScript · Local Systems</span>
        </div>
        <div className="ld-bot">
          <p className="ld-num">
            <small>Opening up the work</small>
            <span ref={numRef}>000</span>
          </p>
          <div className="ld-bar">
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
