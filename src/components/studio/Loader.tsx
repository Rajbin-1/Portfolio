import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { KRISHNA_FINGER_PATH, SudarshanWheel, krishnaHandSrc } from "./Story";

const FILL = 2300;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function Loader() {
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const handStageRef = useRef<HTMLDivElement>(null);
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

    const timers: number[] = [];
    let raf = 0;
    let done = false;
    let spinningOut = false;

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

    let angle = 0;
    let lastNow: number | null = null;

    const paint = (p: number, dt: number) => {
      root.style.setProperty("--p", p.toFixed(4));

      // Smooth spin acceleration from gentle turn to luminous speed
      const spinPower = Math.pow(Math.max(0.06, p), 2.1);
      const speedDegPerSec = spinningOut ? 1320 : 42 + spinPower * 960;
      angle -= speedDegPerSec * dt;

      const tiltX = 58 - Math.min(1, p) * 12;
      const scaleW = 0.96 + Math.min(1, p) * 0.06;

      if (wheelRef.current) {
        wheelRef.current.style.transform = `translate3d(-50%, -50%, 130px) rotateX(${tiltX.toFixed(2)}deg) rotateY(-8deg) rotateZ(${angle.toFixed(2)}deg) scale(${scaleW.toFixed(3)})`;
      }

      if (auraRef.current) {
        const glow = Math.pow(Math.min(1, p), 1.45);
        auraRef.current.style.opacity = (0.14 + glow * 0.86).toFixed(3);
        auraRef.current.style.transform = `translate3d(-50%, -50%, 10px) scale(${(0.75 + glow * 0.95).toFixed(3)})`;
      }

      if (handStageRef.current && !spinningOut) {
        const lift = Math.min(1, p * 3.2);
        const yOff = (1 - lift) * 14;
        handStageRef.current.style.transform = `translate3d(-50%, ${yOff.toFixed(1)}px, 0)`;
      }
    };

    const finish = () => {
      spinningOut = true;
      root.classList.add("out");
      timers.push(window.setTimeout(ready, 460));
      timers.push(window.setTimeout(bailOut, 1380));
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      num.textContent = "100";
      paint(1, 0);
      timers.push(window.setTimeout(finish, 360));
    } else {
      let t0: number | null = null;
      let shown = 0;
      let finishScheduled = false;

      const tick = (now: number) => {
        if (t0 === null) t0 = now;
        const dt = lastNow === null ? 0.016 : Math.min(0.04, (now - lastNow) / 1000);
        lastNow = now;

        if (!spinningOut) {
          const want = Math.min(ease(Math.min(1, (now - t0) / FILL)), loaded);
          shown += (want - shown) * 0.16;
          if (want - shown < 0.002) shown = want;
          num.textContent = String(Math.round(shown * 100)).padStart(3, "0");
          paint(shown, dt);
          if (shown >= 1 && !finishScheduled) {
            finishScheduled = true;
            timers.push(window.setTimeout(finish, 220));
          }
        } else {
          paint(1, dt);
        }

        if (!done) raf = requestAnimationFrame(tick);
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
      <div className="ld-screen-glow" />

      <div ref={handStageRef} className="ld-hand-stage">
        <div ref={auraRef} className="ld-chakra-aura" />

        <div className="ld-hand-crop">
          <img
            src={krishnaHandSrc}
            alt=""
            className="ld-hand-img"
            draggable={false}
          />
        </div>

        <div ref={wheelRef} className="ld-chakra-wheel">
          <SudarshanWheel className="chakra-svg" />
        </div>

        <svg
          className="ld-finger-pop"
          viewBox="0 0 848 1264"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <clipPath id="ld-krishna-finger-tip-clip">
              <path d={KRISHNA_FINGER_PATH} />
            </clipPath>
          </defs>
          <g clipPath="url(#ld-krishna-finger-tip-clip)">
            <rect x="446" y="282" width="84" height="94" className="ld-finger-back" />
            <image
              href={krishnaHandSrc}
              width="848"
              height="1264"
              className="ld-finger-img"
            />
          </g>
        </svg>
      </div>

      <div className="ld-light-wash" />

      <div className="ld-hud">
        <div className="ld-top">
          <span>
            <b>Rajbin Karki</b>
          </span>
          <span>Kathmandu</span>
        </div>
        <div className="ld-bot">
          <p className="ld-num">
            <small>Loading</small>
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
