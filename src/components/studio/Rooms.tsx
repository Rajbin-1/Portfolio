import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { ProjectDoor, rooms } from "./data";
import { Arrow } from "./Hero";

const ANG = 74;

function spring(k: number, d: number, render: (v: number) => void) {
  let x = 0;
  let v = 0;
  let target = 0;
  let raf = 0;
  let last = 0;

  const step = (now: number) => {
    const dt = Math.min(0.032, (now - (last || now)) / 1000);
    last = now;
    const f = k * (target - x) - d * v;
    v += f * dt;
    x += v * dt;
    render(x);
    if (Math.abs(target - x) > 0.001 || Math.abs(v) > 0.001) {
      raf = requestAnimationFrame(step);
    } else {
      x = target;
      v = 0;
      render(x);
      raf = 0;
      last = 0;
    }
  };

  render(0);
  return {
    set(t: number) {
      target = t;
      if (!raf) raf = requestAnimationFrame(step);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

export function Rooms() {
  const secRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const dinfoRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const unitRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [info, setInfo] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);

  const api = useRef<{ openDoor: (i: number) => void; leave: (then?: () => void) => void }>({
    openDoor: () => {},
    leave: () => {},
  });

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useEffect(() => {
    const sec = secRef.current;
    const wall = wallRef.current;
    const dinfo = dinfoRef.current;
    const badge = cursorRef.current;
    if (!sec || !wall || !dinfo || !badge) return;

    const units = unitRefs.current.filter(Boolean) as HTMLLIElement[];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const root = document.documentElement;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    let busy = false;
    let walkRaf = 0;
    let cur = -1;
    let pushed = false;

    const doors = units.map((u) => {
      const door = u.querySelector<HTMLElement>(".door");
      const way = u.querySelector<HTMLButtonElement>(".doorway");
      const s = spring(108, 15, (o) => {
        if (door) door.style.transform = `rotateY(${Math.max(0, o) * ANG}deg)`;
        u.style.setProperty("--o", Math.max(0, o).toFixed(4));
      });
      return { u, s, way };
    });

    let io: IntersectionObserver | null = null;
    sec.classList.remove("pre");
    if (!reduced && sec.getBoundingClientRect().top > window.innerHeight * 0.82) {
      sec.classList.add("pre");
      io = new IntersectionObserver(
        (es) => {
          if (!es.some((e) => e.isIntersecting)) return;
          sec.classList.add("in");
          requestAnimationFrame(() => sec.classList.remove("pre"));
          io?.disconnect();
        },
        { threshold: 0.18 },
      );
      io.observe(sec);
    }

    let over = false;
    const place = (e: PointerEvent) => {
      badge.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
    };
    const showBadge = (on: boolean) => {
      over = on;
      badge.classList.toggle("on", on);
    };

    let active = -1;
    let token = 0;
    let px = -1;
    let py = -1;

    const show = (i: number) => {
      const my = ++token;
      units.forEach((u, k) => u.classList.toggle("on", k === i));
      sec.classList.add("focus");

      const placeInfo = () => {
        if (my !== token || active !== i || !dinfo) return;
        setInfo(i);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (my !== token || active !== i || !dinfo) return;
            const wr = wall.getBoundingClientRect();
            const r = units[i].getBoundingClientRect();
            const pad = 18;
            const last = units.length - 1;
            let zoneLeft: number;
            let zoneRight: number;

            if (i <= 2) {
              zoneLeft = units[i + 1].getBoundingClientRect().left + pad;
              zoneRight = units[last].getBoundingClientRect().right;
            } else {
              zoneLeft = units[0].getBoundingClientRect().left;
              zoneRight = units[i - 1].getBoundingClientRect().right - pad;
            }

            const avail = Math.max(220, zoneRight - zoneLeft);
            const w = Math.min(avail, 24 * 16);
            dinfo.style.width = w + "px";
            dinfo.style.left = zoneLeft - wr.left + (avail - w) / 2 + "px";

            const idealTop = r.top - wr.top + r.height * 0.48 - dinfo.offsetHeight / 2;
            const minTop = r.top - wr.top + 8;
            dinfo.style.top = Math.max(minTop, idealTop) + "px";
            dinfo.classList.add("on");
          });
        });
      };

      if (dinfo.classList.contains("on")) {
        dinfo.classList.remove("on");
        later(placeInfo, 130);
      } else {
        placeInfo();
      }
    };

    const hide = () => {
      token++;
      sec.classList.remove("focus");
      units.forEach((u) => u.classList.remove("on"));
      dinfo.classList.remove("on");
    };

    const setHover = (i: number) => {
      if (busy) i = -1;
      if (i === active) return;
      active = i;
      if (i < 0) hide();
      else show(i);
    };

    const under = (el: Element | null) => {
      const w = el?.closest?.(".doorway");
      return w ? units.findIndex((u) => u.contains(w)) : -1;
    };

    const onMove = (e: PointerEvent) => {
      if (over) place(e);
      if (!canHover) return;
      px = e.clientX;
      py = e.clientY;
      setHover(under(e.target as Element));
    };

    const onScroll = () => {
      if (canHover && px >= 0) setHover(under(document.elementFromPoint(px, py)));
    };

    const onLeaveDoc = () => {
      px = -1;
      setHover(-1);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("pointerleave", onLeaveDoc);

    const cleanups: (() => void)[] = [];
    doors.forEach((d, i) => {
      if (!d.way) return;
      const enterH = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        place(e);
        showBadge(true);
        if (!busy) d.s.set(0.32);
      };
      const leaveH = () => {
        showBadge(false);
        if (!busy) d.s.set(0);
      };
      const focusH = () => {
        if (!busy && canHover) setHover(i);
      };
      const blurH = () => {
        if (px < 0 || under(document.elementFromPoint(px, py)) !== i) setHover(-1);
      };
      const clickH = () => enter(i);

      d.way.addEventListener("pointerenter", enterH);
      d.way.addEventListener("pointerleave", leaveH);
      d.way.addEventListener("focus", focusH);
      d.way.addEventListener("blur", blurH);
      d.way.addEventListener("click", clickH);
      cleanups.push(() => {
        d.way?.removeEventListener("pointerenter", enterH);
        d.way?.removeEventListener("pointerleave", leaveH);
        d.way?.removeEventListener("focus", focusH);
        d.way?.removeEventListener("blur", blurH);
        d.way?.removeEventListener("click", clickH);
      });
    });

    function enter(i: number) {
      if (busy) return;
      busy = true;
      showBadge(false);
      setHover(-1);
      active = -1;
      hide();
      const d = doors[i];
      doors.forEach((o, k) => {
        if (k !== i) o.s.set(0);
      });
      d.u.classList.add("press");
      later(() => d.u.classList.remove("press"), 380);
      later(() => d.s.set(1), reduced ? 0 : 150);
      later(() => through(i), reduced ? 0 : 660);
    }

    const swallow = (e: Event) => {
      if ((e.target as Element | null)?.closest?.(".roomv")) return;
      e.preventDefault();
    };

    function holdScroll(on: boolean) {
      if (on) {
        lenisRef.current?.stop();
        window.addEventListener("wheel", swallow, { passive: false });
        window.addEventListener("touchmove", swallow, { passive: false });
      } else {
        lenisRef.current?.start();
        window.removeEventListener("wheel", swallow);
        window.removeEventListener("touchmove", swallow);
      }
    }

    let lastZoom = { tx: 0, ty: 0, sEnd: 1 };

    function through(i: number) {
      if (!sec) return;
      const u = units[i];
      const opening = u.querySelector(".opening");
      const doorEl = u.querySelector(".door");
      if (!opening || !doorEl) {
        busy = false;
        return;
      }
      const r = opening.getBoundingClientRect();
      const dr = doorEl.getBoundingClientRect();
      const gapL = Math.min(Math.max(dr.right, r.left), r.right - 6);
      const gw = Math.max(r.right - gapL, 10);
      const gh = r.height;
      const cx = (gapL + r.right) / 2;
      const cy = r.top + gh * 0.5;

      holdScroll(true);
      root.classList.add("walking");
      const sr = sec.getBoundingClientRect();
      sec.style.transformOrigin = `${cx - sr.left}px ${cy - sr.top}px`;
      sec.classList.add("through");

      const tx = window.innerWidth / 2 - cx;
      const ty = window.innerHeight / 2 - cy;
      const sEnd = Math.max(window.innerWidth / gw, window.innerHeight / gh) * 1.15;
      lastZoom = { tx, ty, sEnd };
      const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const t0 = performance.now();
      const D = reduced ? 1 : 1250;
      let handed = false;

      const step = (now: number) => {
        if (!sec) return;
        const p = Math.min(1, (now - t0) / D);
        const e = ease(p);
        const sc = Math.exp(Math.log(sEnd) * e);
        const f = Math.min(1, e * 1.6);
        sec.style.transform = `translate(${tx * f}px, ${ty * f}px) scale(${sc})`;
        if (!handed && (sc >= sEnd / 1.15 || p >= 1)) {
          handed = true;
          cur = i;
          setClosing(false);
          setEntered(false);
          setOpen(i);
          later(() => setEntered(true), 30);
          try {
            history.pushState({ room: i }, "", `#${rooms[i].id}`);
            pushed = true;
          } catch {
            pushed = false;
          }
        }
        if (p < 1) walkRaf = requestAnimationFrame(step);
      };

      walkRaf = requestAnimationFrame(step);
    }

    let afterLeave: (() => void) | null = null;
    function leaveRoom() {
      if (cur < 0 || !sec) return;
      const d = doors[cur];
      const { tx, ty, sEnd } = lastZoom;
      setEntered(false);

      later(() => {
        cancelAnimationFrame(walkRaf);
        setClosing(true);
        later(() => {
          setOpen(null);
          setClosing(false);
        }, reduced ? 0 : 380);

        const t0 = performance.now();
        const D = reduced ? 1 : 1050;
        const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
        let doorShut = false;

        const step = (now: number) => {
          if (!sec) return;
          const p = Math.min(1, (now - t0) / D);
          const e = ease(p);
          const inv = 1 - e;
          const sc = Math.exp(Math.log(sEnd) * inv);
          const f = Math.min(1, inv * 1.6);
          sec.style.transform = `translate(${tx * f}px, ${ty * f}px) scale(${sc})`;

          if (!doorShut && p >= 0.45) {
            doorShut = true;
            d.s.set(0);
          }

          if (p < 1) {
            walkRaf = requestAnimationFrame(step);
          } else {
            sec.style.transform = "";
            sec.style.transformOrigin = "";
            sec.classList.remove("through");
            if (!doorShut) d.s.set(0);
            root.classList.remove("walking");
            busy = false;
            holdScroll(false);
            d.way?.focus({ preventScroll: true });
            cur = -1;
            if (afterLeave) {
              const fNext = afterLeave;
              afterLeave = null;
              later(fNext, 80);
            }
          }
        };
        walkRaf = requestAnimationFrame(step);
      }, reduced ? 0 : 280);
    }

    const leave = (then?: () => void) => {
      if (cur < 0) return;
      afterLeave = then ?? null;
      if (pushed) {
        pushed = false;
        history.back();
      } else {
        leaveRoom();
      }
    };

    const onPop = () => {
      if (cur >= 0 && !(history.state && history.state.room !== undefined)) {
        pushed = false;
        leaveRoom();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && cur >= 0) leave();
    };

    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);

    const openDoor = (i: number) => {
      if (busy || !sec) return;
      const top = sec.getBoundingClientRect().top + window.scrollY;
      if (Math.abs(window.scrollY - top) > 4) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(top, { duration: 0.85, easing: (x: number) => 1 - Math.pow(1 - x, 3) });
        } else {
          window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
        }
      }
      const t0 = performance.now();
      const settle = () => {
        if (Math.abs(window.scrollY - top) > 24 && performance.now() - t0 < 1500) {
          return requestAnimationFrame(settle);
        }
        enter(i);
      };
      requestAnimationFrame(settle);
    };

    const onDoor = (e: Event) => openDoor((e as CustomEvent<number>).detail);
    window.addEventListener("studio:door", onDoor);
    api.current = { openDoor, leave };

    return () => {
      io?.disconnect();
      sec.classList.remove("pre");
      timers.forEach(window.clearTimeout);
      cancelAnimationFrame(walkRaf);
      doors.forEach((d) => d.s.stop());
      cleanups.forEach((f) => f());
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      root.removeEventListener("pointerleave", onLeaveDoc);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("studio:door", onDoor);
      window.removeEventListener("wheel", swallow);
      window.removeEventListener("touchmove", swallow);
      root.classList.remove("walking");
    };
  }, []);

  const r = rooms[info];

  return (
    <>
      <section ref={secRef} className="rooms" id="work" aria-labelledby="rooms-title">
        <div ref={wallRef} className="wrap rooms-wall">
          <h2 id="rooms-title" className="sr-only">
            Active builds, one door per project
          </h2>
          <p className="display paint" aria-hidden="true">
            Active builds
            <br />
            behind every door
          </p>

          <div ref={dinfoRef} className="dinfo" aria-live="polite">
            <span className="mono dinfo-tag">{r.statusTag}</span>
            <h3>{r.title}</h3>
            <p className="dinfo-summary">{r.summary}</p>
          </div>

          <ul className="doors doors-five">
            {rooms.map((room, i) => (
              <li
                key={room.id}
                ref={(el) => {
                  unitRefs.current[i] = el;
                }}
                className={`unit unit--${room.variant}`}
                style={{ "--i": i, "--door": room.door } as React.CSSProperties}
              >
                <button
                  type="button"
                  className="doorway"
                  aria-label={`Open ${room.title}: ${room.statusTag} — ${room.summary}`}
                >
                  <span className="casing">
                    <span className="casing-cornice" />
                    <span className="casing-frieze" />
                  </span>
                  <span className="opening">
                    <span className="room-dark">
                      <span className="room-glow" />
                    </span>
                    <span className="door">
                      <span className="hinges" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>

                      {room.variant === "plank-window" ? (
                        <>
                          <span className="door-planks" />
                          <span className="door-window-tall" />
                        </>
                      ) : (
                        <span className="door-panels">
                          <span
                            className={`panel-cell panel-top ${room.variant === "navy-glazed" ? "is-glass" : ""}`}
                          />
                          <span
                            className={`panel-cell panel-top ${room.variant === "navy-glazed" ? "is-glass" : ""}`}
                          />
                          <span className="panel-cell panel-mid" />
                          <span className="panel-cell panel-mid" />
                          <span className="panel-cell panel-bot" />
                          <span className="panel-cell panel-bot" />
                        </span>
                      )}

                      {(room.variant === "yellow-knocker" || room.variant === "plank-window") && (
                        <span
                          className={`knocker ${room.variant === "yellow-knocker" ? "is-iron" : "is-brass"}`}
                          aria-hidden="true"
                        >
                          <span className="knocker-plate" />
                          <span className="knocker-ring" />
                        </span>
                      )}

                      {(room.variant === "navy-glazed" || room.variant === "sage-classic") && (
                        <span className="mailslot" aria-hidden="true" />
                      )}

                      {room.variant === "sage-classic" || room.variant === "plank-window" ? (
                        <span className="center-knob" aria-hidden="true" />
                      ) : null}

                      {room.variant !== "sage-classic" && room.variant !== "plank-window" && (
                        <span
                          className={`lockset ${room.variant === "yellow-knocker" ? "is-iron" : "is-brass"}`}
                          aria-hidden="true"
                        >
                          <span className="deadbolt" />
                          {room.variant === "navy-glazed" || room.variant === "crimson-panel" ? (
                            <span className="handle-lever" />
                          ) : (
                            <span className="handle-knob" />
                          )}
                        </span>
                      )}

                      {room.variant === "sage-classic" && (
                        <span className="lockset is-brass is-bolt-only" aria-hidden="true">
                          <span className="deadbolt" />
                        </span>
                      )}

                      <span
                        className={`kickplate ${room.variant === "crimson-panel" ? "is-tall" : ""}`}
                        aria-hidden="true"
                      />
                      <span className="door-shade" />
                    </span>
                    <span className="sill" />
                  </span>
                </button>
                <div className="door-caption">
                  <span className="mono">{room.statusTag}</span>
                  <strong>{room.title}</strong>
                  <p>{room.summary}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div ref={cursorRef} className="door-cursor" aria-hidden="true">
        Click to enter
      </div>

      {open !== null && (
        <RoomView
          room={rooms[open]}
          index={open}
          entered={entered}
          closing={closing}
          onBack={() => api.current.leave()}
          onNext={() => {
            const n = (open + 1) % rooms.length;
            api.current.leave(() => api.current.openDoor(n));
          }}
        />
      )}
    </>
  );
}

import { StepStack, type Step } from "@/src/components/ui/step-stack";

function isLightDoor(hex: string): boolean {
  return hex === "#ebd074" || hex === "#73927b";
}

function getProjectSteps(room: ProjectDoor): Step[] {
  const tint = room.door;
  const tintInk = isLightDoor(room.door) ? "#0d0d10" : "#ffffff";

  const realWorldContext: Record<string, { title: string; body: string }> = {
    "white-base": {
      title: "Consumer Laptop Hardware",
      body: "Engineered specifically to run focused AI workloads locally on ordinary student laptops in Nepal—cutting out expensive cloud GPU bills and constant internet dependencies.",
    },
    aethernode: {
      title: "Always-On Offline Gateway",
      body: "Unifies local model registries, capability checks, and dynamic routing into one dependable local layer that never halts during network drops.",
    },
    swaroop: {
      title: "Kathmandu UV, AQI & NPR",
      body: "Adapts morning and evening teenage skincare routines in real time based on local Kathmandu UV indices, winter air quality, and humidity, with honest local NPR store prices.",
    },
    "offline-ride-nepal": {
      title: "Transit Corridor Routing",
      body: "Caches commuter corridors and fair fare calculations locally so passengers can look up routes and fare estimates even while traveling through cellular dead zones.",
    },
    kancha: {
      title: "Voice Navigation For Elders",
      body: "Replaces intimidating multi-step phone menus and tiny touch targets with calm, natural voice prompts so elders can make calls and messages independently.",
    },
  };

  const ctx = realWorldContext[room.id] || {
    title: "Real-World Nepal Conditions",
    body: "Built specifically around local hardware, low-bandwidth networks, and practical community utility in Kathmandu.",
  };

  const stepsData = [
    {
      num: "01",
      tag: "The Concept",
      title: room.title,
      body: room.plainDescription,
      meta: "Core Architecture",
      points: undefined,
      tags: undefined,
      action: undefined,
    },
    {
      num: "02",
      tag: "Execution Flow",
      title: "Local Execution Flow",
      body: undefined,
      points: room.points,
      meta: "Zero Cloud Dependency",
      tags: undefined,
      action: undefined,
    },
    {
      num: "03",
      tag: "Tech Stack",
      title: room.tech.slice(0, 2).join(" & "),
      body: "Crafted with lightweight runtimes and minimal external dependencies for instantaneous local response.",
      tags: room.tech,
      points: undefined,
      meta: "Languages & Runtimes",
      action: undefined,
    },
    {
      num: "04",
      tag: "Real-World Context",
      title: ctx.title,
      body: ctx.body,
      points: undefined,
      tags: undefined,
      meta: "Kathmandu, Nepal",
      action: undefined,
    },
    {
      num: "05",
      tag: "Status & Access",
      title: room.statusTag,
      body: "Actively developed by Rajbin Karki in Kathmandu, Nepal. Continually tested and refined for practical speed.",
      points: undefined,
      tags: undefined,
      meta: "Rajbin Karki · Grade 10",
      action: (
        <div className="mt-[5cqw] pt-[4cqw] border-t border-[color-mix(in_srgb,var(--step-ink,#fafafa)_15%,transparent)] flex flex-wrap gap-[3cqw]">
          {room.live ? (
            <a
              href={room.live}
              target="_blank"
              rel="noopener noreferrer"
              className="live-btn"
              style={{
                background: room.door,
                color: isLightDoor(room.door) ? "#0d0d10" : "#ffffff",
                boxShadow: `0 8px 24px -4px color-mix(in srgb, ${room.door} 45%, rgba(0, 0, 0, 0.4))`,
              }}
            >
              <span>{room.liveLabel ?? `Visit ${room.title}`}</span>
              <Arrow size={16} />
            </a>
          ) : room.code ? (
            <a
              href={room.code}
              target="_blank"
              rel="noopener noreferrer"
              className="live-btn"
              style={{
                background: room.door,
                color: isLightDoor(room.door) ? "#0d0d10" : "#ffffff",
                boxShadow: `0 8px 24px -4px color-mix(in srgb, ${room.door} 45%, rgba(0, 0, 0, 0.4))`,
              }}
            >
              <span>View Code on GitHub</span>
              <Arrow size={16} />
            </a>
          ) : (
            <div
              className="mono text-[3.4cqw] tracking-[0.08em] py-[2.4cqw] px-[4.5cqw] rounded-full inline-block font-semibold"
              style={{
                background: "color-mix(in srgb, var(--step-ink, #fafafa) 10%, transparent)",
                border: "1px solid color-mix(in srgb, var(--step-ink, #fafafa) 20%, transparent)",
                color: "var(--step-ink, #fafafa)",
              }}
            >
              Active Build · Link coming soon
            </div>
          )}
        </div>
      ),
    },
  ];

  return stepsData.map((s, idx) => ({
    label: `${s.num} — ${s.title}: ${s.body || ""}`,
    tint,
    tintInk,
    content: (
      <div
        className="h-full w-full rounded-[var(--radius)] flex flex-col justify-between [container-type:size]"
        style={{
          background: "var(--step-bg, #161619)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          boxShadow:
            "0 32px 75px -20px rgba(0, 0, 0, 0.55), 0 12px 30px -10px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.18)",
          padding: "clamp(24px, 6.4cqw, 42px)",
        }}
      >
        <div>
          <div className="flex items-start justify-between gap-4">
            <span
              className="text-[17cqw] font-light leading-[0.8] tracking-[-0.06em] font-mono"
              style={{ color: "var(--step-accent, #fafafa)" }}
            >
              {s.num}
            </span>
            <span
              className="mt-2 text-[3.4cqw] font-mono font-semibold tracking-[0.14em] uppercase rounded-full px-[3.2cqw] py-[1.2cqw]"
              style={{
                background: "color-mix(in srgb, var(--step-accent, #fafafa) 12%, transparent)",
                border: "1px solid color-mix(in srgb, var(--step-accent, #fafafa) 25%, transparent)",
                color: "var(--step-ink, #fafafa)",
              }}
            >
              {s.tag}
            </span>
          </div>

          <h3
            className="mt-[4.5cqw] text-[7.8cqw] font-bold leading-[1.12] tracking-[-0.035em]"
            style={{ color: "var(--step-ink, #fafafa)" }}
          >
            {s.title}
          </h3>

          {s.body && (
            <p
              className="mt-[3.5cqw] text-[4.2cqw] leading-[1.6] font-normal"
              style={{ color: "var(--step-mute, #d4d4d8)" }}
            >
              {s.body}
            </p>
          )}

          {s.points && (
            <ul className="mt-[3.5cqw] space-y-[2.4cqw]">
              {s.points.map((pt) => (
                <li
                  key={pt}
                  className="relative pl-[4.5cqw] text-[4cqw] leading-[1.5]"
                  style={{ color: "var(--step-mute, #d4d4d8)" }}
                >
                  <span
                    className="absolute left-0 font-bold"
                    style={{ color: "var(--step-accent, #fafafa)" }}
                  >
                    →
                  </span>
                  {pt}
                </li>
              ))}
            </ul>
          )}

          {s.tags && (
            <div className="mt-[4.5cqw] flex flex-wrap gap-[2cqw]">
              {s.tags.map((t, tidx) => (
                <span
                  key={t}
                  className="rounded-lg px-[3.2cqw] py-[1.4cqw] text-[3.4cqw] font-semibold"
                  style={{
                    background:
                      tidx < 2
                        ? "color-mix(in srgb, var(--step-accent, #fafafa) 22%, transparent)"
                        : "color-mix(in srgb, var(--step-ink, #fafafa) 8%, transparent)",
                    border: "1px solid color-mix(in srgb, var(--step-ink, #fafafa) 18%, transparent)",
                    color: "var(--step-ink, #fafafa)",
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}

          {s.action}
        </div>

        <div className="mt-[6cqw] pt-[3.5cqw] flex items-center justify-between border-t border-[color-mix(in_srgb,var(--step-ink,#fafafa)_15%,transparent)]">
          <span
            className="text-[3.2cqw] font-mono tracking-[0.14em] uppercase font-medium"
            style={{ color: "var(--step-mute, #a1a1aa)" }}
          >
            {s.meta}
          </span>
          <span className="flex gap-[1.5cqw] w-[34cqw]">
            {[0, 1, 2, 3, 4].map((j) => (
              <span
                key={j}
                className="h-[1.1cqw] flex-1 rounded-full transition-colors duration-300"
                style={{
                  background:
                    j <= idx
                      ? "var(--step-accent, #fafafa)"
                      : "var(--step-track, rgba(255,255,255,0.18))",
                }}
              />
            ))}
          </span>
        </div>
      </div>
    ),
  }));
}

function RoomView({
  room,
  index,
  entered,
  closing,
  onBack,
  onNext,
}: {
  room: ProjectDoor;
  index: number;
  entered: boolean;
  closing: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const backRef = useRef<HTMLButtonElement>(null);
  const roomvRef = useRef<HTMLDivElement>(null);
  const next = rooms[(index + 1) % rooms.length];

  useEffect(() => {
    if (entered) backRef.current?.focus({ preventScroll: true });
    if (roomvRef.current) roomvRef.current.scrollTop = 0;
  }, [entered, room.id]);

  const onBackdrop = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onBack();
  };

  const steps = getProjectSteps(room);
  const tintInk = isLightDoor(room.door) ? "#0d0d10" : "#ffffff";
  const targetUrl = room.live || room.code;
  const visitBtnText = isLightDoor(room.door) ? "#0d0d10" : "#ffffff";

  return (
    <div
      ref={roomvRef}
      className={`roomv ${entered ? "is-in" : ""} ${closing ? "is-closing" : ""}`}
      style={
        {
          "--room-sole-bg": `radial-gradient(ellipse 95% 75% at 50% 8%, color-mix(in srgb, ${room.door} 36%, #08080a) 0%, #0d0c0b 100%)`,
          "--door-tint": room.door,
        } as React.CSSProperties
      }
      role="dialog"
      aria-modal="true"
      aria-label={`${room.title} active build`}
      data-lenis-prevent
      onClick={onBackdrop}
    >
      <header className="room-nav">
        <button ref={backRef} type="button" className="roomv-chip" onClick={onBack}>
          <span style={{ display: "inline-flex", transform: "scaleX(-1)" }}>
            <Arrow size={14} />
          </span>
          Back to the doors
        </button>

        <div className="room-nav-right">
          <span className="room-door-num mono">
            Door {String(index + 1).padStart(2, "0")} / {String(rooms.length).padStart(2, "0")}
          </span>

          {targetUrl ? (
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="room-visit-btn"
              style={{
                backgroundColor: room.door,
                color: visitBtnText,
                boxShadow: `0 8px 24px -4px color-mix(in srgb, ${room.door} 48%, rgba(0, 0, 0, 0.4))`,
              }}
            >
              <span>Visit Project</span>
              <Arrow size={15} />
            </a>
          ) : (
            <span
              className="room-visit-btn is-coming"
              style={{
                backgroundColor: `color-mix(in srgb, ${room.door} 16%, #1f1f23)`,
                borderColor: `color-mix(in srgb, ${room.door} 40%, rgba(255,255,255,0.15))`,
                color: "#e4e4e7",
              }}
            >
              <span>Active Build · Soon</span>
            </span>
          )}
        </div>
      </header>

      <div className="room-stack-container" onClick={onBackdrop}>
        <StepStack
          steps={steps}
          marquee={room.title.toUpperCase()}
          length={3.8}
          aspect={1.08}
          radius={26}
          tint={room.door}
          tintInk={tintInk}
          curl={102}
          bounce={0.45}
          marqueeClassName="text-[clamp(4.6rem,13vw,12.5rem)] leading-none font-black tracking-[-0.04em] text-black/30 select-none pointer-events-none"
        />
      </div>

      <div className="room-outro">
        <p className="mono text-[13px] tracking-[0.16em] uppercase text-zinc-900 font-bold">
          Next Project Door
        </p>
        <button type="button" className="room-outro-next" onClick={onNext}>
          <span>{next.title}</span>
          <Arrow size={26} />
        </button>
        <div className="mt-8">
          <button type="button" className="room-outro-back" onClick={onBack}>
            Return to all doors
          </button>
        </div>
      </div>

      <div className="roomv-veil" aria-hidden="true" />
    </div>
  );
}
