import { useLenis } from "lenis/react";
import { FlipCalendar } from "./FlipCalendar";
import { Portrait } from "./Portrait";
import { flipWords, profile } from "./data";

export function Arrow({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8h10M9 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Hero() {
  const lenis = useLenis();

  const scrollTo = (selector: string) => {
    if (lenis) lenis.scrollTo(selector, { offset: -40 });
    else document.querySelector(selector)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="hero" id="top">
      <div className="wrap hero-grid">
        <div>
          <h1 className="display">
            <span className="sr-only">
              Hi, I&apos;m {profile.name}. I build {flipWords.join(", ")}.
            </span>
            <span aria-hidden="true" className="rise" style={{ "--d": 0, display: "block" } as React.CSSProperties}>
              Hi, I&apos;m {profile.first}.
            </span>
            <span aria-hidden="true" className="dim rise" style={{ "--d": 1 } as React.CSSProperties}>
              I build
            </span>
          </h1>

          <div className="rise cal-line" style={{ "--d": 2 } as React.CSSProperties}>
            <FlipCalendar words={flipWords} />
          </div>

          <div className="hero-actions rise" style={{ "--d": 3 } as React.CSSProperties}>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("#work");
              }}
              className="btn btn-dark"
            >
              See active builds
              <span className="btn-arrow">
                <Arrow />
              </span>
            </a>
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("#contact");
              }}
              className="btn btn-ghost"
            >
              Get in touch
            </a>
          </div>
        </div>
      </div>

      <Portrait />

      <div className="hero-strip rise" style={{ "--d": 4 } as React.CSSProperties}>
        <div className="wrap mono">
          <span>{profile.place}</span>
          <span>Python · JavaScript</span>
          <a
            href="#work"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("#work");
            }}
            className="scroll-cue"
          >
            Scroll to explore
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M5 1v8M1.5 5.5 5 9l3.5-3.5" stroke="currentColor" strokeWidth="1.3" fill="none" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
