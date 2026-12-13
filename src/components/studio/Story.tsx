import { useEffect, useRef, useState } from "react";
import { story } from "./data";
import krishnaHandSrc from "../../assets/images/krishna_hand_clean_1797085489536.jpg";

export { krishnaHandSrc };
export const KRISHNA_FINGER_PATH =
  "M 480 287 C 472 287, 463 292, 457 299 C 453 306, 451 317, 452 332 C 452 341, 453 349, 454 356 Q 489 370 524 356 C 522 346, 518 336, 514 326 C 508 311, 502 299, 495 292 C 490 288, 485 287, 480 287 Z";

function Odometer({ value }: { value: string }) {
  return (
    <span className="odo" aria-label={value}>
      {value.split("").map((d, p) => (
        <span
          key={p}
          className="odo-col"
          aria-hidden="true"
          style={{ transform: `translateY(${-Number(d)}em)`, "--p": p } as React.CSSProperties}
        >
          {Array.from({ length: 10 }, (_, n) => (
            <span key={n}>{n}</span>
          ))}
        </span>
      ))}
    </span>
  );
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function SudarshanWheel({ className = "" }: { className?: string }) {
  const teeth = Array.from({ length: 24 }, (_, i) => i);
  const spokes = Array.from({ length: 12 }, (_, i) => i);

  const toothPoints = teeth
    .map((i) => {
      const a0 = (i / 24) * Math.PI * 2;
      const aMid = ((i + 0.5) / 24) * Math.PI * 2;
      const a1 = ((i + 1) / 24) * Math.PI * 2;
      const rIn = 83;
      const rOut = 98;
      return [
        `${r2(Math.cos(a0) * rIn)},${r2(Math.sin(a0) * rIn)}`,
        `${r2(Math.cos(aMid) * rOut)},${r2(Math.sin(aMid) * rOut)}`,
        `${r2(Math.cos(a1) * rIn)},${r2(Math.sin(a1) * rIn)}`,
      ].join(" ");
    })
    .join(" ");

  return (
    <svg className={className} viewBox="-104 -104 208 208" aria-hidden="true">
      <defs>
        <linearGradient id="chakra-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8e19b" />
          <stop offset="48%" stopColor="#cfa03e" />
          <stop offset="100%" stopColor="#8f6319" />
        </linearGradient>
        <linearGradient id="chakra-rim" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#a67723" />
          <stop offset="50%" stopColor="#f5db8c" />
          <stop offset="100%" stopColor="#94681a" />
        </linearGradient>
      </defs>

      <polygon points={toothPoints} fill="url(#chakra-gold)" stroke="#6f4a10" strokeWidth="1" />
      <circle r="83" fill="#2a1c07" fillOpacity="0.14" stroke="url(#chakra-rim)" strokeWidth="7" />
      <circle r="76" fill="none" stroke="#f8e3a3" strokeWidth="1.2" opacity="0.85" />
      <circle r="60" fill="none" stroke="url(#chakra-gold)" strokeWidth="3.5" />
      <circle r="28" fill="none" stroke="url(#chakra-gold)" strokeWidth="3" />

      {spokes.map((i) => {
        const a = (i / 12) * Math.PI * 2;
        const aL = a - 0.11;
        const aR = a + 0.11;
        return (
          <g key={i}>
            <path
              d={`M ${r2(Math.cos(aL) * 28)} ${r2(Math.sin(aL) * 28)} Q ${r2(Math.cos(a) * 54)} ${r2(Math.sin(a) * 54)} ${r2(Math.cos(a) * 75)} ${r2(Math.sin(a) * 75)} Q ${r2(Math.cos(aR) * 54)} ${r2(Math.sin(aR) * 54)} ${r2(Math.cos(aR) * 28)} ${r2(Math.sin(aR) * 28)} Z`}
              fill="url(#chakra-gold)"
              stroke="#785012"
              strokeWidth="0.9"
            />
            <circle cx={r2(Math.cos(a) * 67)} cy={r2(Math.sin(a) * 67)} r="2.2" fill="#fff0b8" />
          </g>
        );
      })}

      <circle r="21" fill="url(#chakra-rim)" stroke="#6f4a10" strokeWidth="1.2" />
      <circle r="13.5" fill="#2a1c07" fillOpacity="0.28" stroke="#f7e2a0" strokeWidth="1.4" />
    </svg>
  );
}

function MiniChakraIcon() {
  return (
    <svg width="18" height="18" viewBox="-12 -12 24 24" fill="none" aria-hidden="true">
      <circle r="8.5" stroke="currentColor" strokeWidth="1.35" strokeDasharray="2.1 1.6" />
      <circle r="5.5" stroke="currentColor" strokeWidth="1.2" />
      <circle r="1.8" fill="currentColor" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <line
          key={deg}
          x1="0"
          y1="-2"
          x2="0"
          y2="-8.2"
          stroke="currentColor"
          strokeWidth="1.15"
          transform={`rotate(${deg})`}
        />
      ))}
    </svg>
  );
}

export function Story() {
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const chapter = story[active];

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-48% 0px -48% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));

    let raf = 0;
    let glowTimer = 0;

    const update = (fromScroll: boolean) => {
      const el = sectionRef.current;
      const rail = railRef.current;
      if (!el) return;

      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) {
        if (dotRef.current) dotRef.current.classList.remove("is-lit", "is-scrolling");
        if (progressRef.current) progressRef.current.classList.remove("is-lit");
        if (fillRef.current && r.top > window.innerHeight) fillRef.current.style.transform = "scaleY(0)";
        return;
      }

      const rr = rail ? rail.getBoundingClientRect() : r;
      const railProg = Math.min(1, Math.max(0, (window.innerHeight / 2 - rr.top) / Math.max(1, rr.height)));
      const secProg = Math.min(1, Math.max(0, (window.innerHeight / 2 - r.top) / Math.max(1, r.height)));
      const lit = railProg > 0.005;

      if (wheelRef.current) {
        wheelRef.current.style.transform = `translate3d(-50%, -50%, 130px) rotateX(58deg) rotateY(-8deg) rotateZ(${(-secProg * 540).toFixed(2)}deg)`;
      }
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${railProg.toFixed(4)})`;
      }
      if (dotRef.current) {
        dotRef.current.classList.toggle("is-lit", lit);
        if (fromScroll && lit) {
          dotRef.current.classList.add("is-scrolling");
          window.clearTimeout(glowTimer);
          glowTimer = window.setTimeout(() => {
            dotRef.current?.classList.remove("is-scrolling");
          }, 600);
        } else if (!lit) {
          dotRef.current.classList.remove("is-scrolling");
        }
      }
      if (progressRef.current) {
        progressRef.current.classList.toggle("is-lit", lit);
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => update(true));
    };

    update(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(glowTimer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="story"
      id="story"
      aria-labelledby="story-title"
      style={{ "--tint": chapter.tint } as React.CSSProperties}
    >
      <div className="story-bg" aria-hidden="true">
        <div className="chakra-bg">
          <div className="chakra-bg-crop">
            <img
              src={krishnaHandSrc}
              alt=""
              className="chakra-hand"
              loading="lazy"
            />
          </div>
          <div ref={wheelRef} className="chakra-wheel">
            <SudarshanWheel className="chakra-svg" />
          </div>
          <svg
            className="chakra-finger-pop"
            viewBox="0 0 848 1264"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <clipPath id="krishna-finger-tip-clip">
                <path d={KRISHNA_FINGER_PATH} />
              </clipPath>
            </defs>
            <g clipPath="url(#krishna-finger-tip-clip)">
              <rect x="446" y="282" width="84" height="94" className="chakra-finger-back" />
              <image
                href={krishnaHandSrc}
                width="848"
                height="1264"
                className="chakra-finger-img"
              />
            </g>
          </svg>
        </div>
      </div>

      <div className="wrap story-grid">
        <div className="story-left">
          <p className="eyebrow">Story</p>
          <h2 id="story-title" className="display">
            Rewind
            <br />
            the tape.
          </h2>
          <Odometer value={chapter.year} />
          <p className="mono story-range">{chapter.range}</p>
          <div
            ref={progressRef}
            className="story-progress"
            style={{ "--spin": `${-active * 60}deg` } as React.CSSProperties}
          >
            <MiniChakraIcon />
            <span>
              <b>{String(active + 1).padStart(2, "0")}</b>/{String(story.length).padStart(2, "0")}
            </span>
            <span className="story-track" style={{ "--prog": (active + 1) / story.length } as React.CSSProperties}>
              <i />
            </span>
          </div>
        </div>

        <div className="story-right">
          <div ref={railRef} className="story-rail" aria-hidden="true">
            <span ref={fillRef} className="story-fill" />
            <span ref={dotRef} className="story-dot" />
          </div>
          <ol>
            {story.map((c, i) => (
              <li
                key={`${c.year}-${c.title}`}
                ref={(el) => {
                  items.current[i] = el;
                }}
                data-i={i}
                className={`chapter ${active === i ? "is-active" : ""}`}
              >
                <span className="year-m" aria-hidden="true">
                  {c.year}
                </span>
                <p className="mono">{c.range}</p>
                <h3>{c.title}</h3>
                <p className="where">{c.where}</p>
                <ul>
                  {c.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
