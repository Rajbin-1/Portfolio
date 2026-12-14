import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLenis } from "lenis/react";
import { ProjectDoor, rooms } from "./data";
import { Arrow } from "./Hero";
import { StepStack, type Step } from "@/src/components/ui/step-stack";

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
  const doorsRef = useRef<HTMLUListElement>(null);
  const dinfoRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const unitRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [info, setInfo] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [mobileDoor, setMobileDoor] = useState(0);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);

  const api = useRef<{
    openDoor: (i: number) => void;
    leave: (then?: () => void) => void;
    goMobileDoor: (i: number) => void;
  }>({
    openDoor: () => {},
    leave: () => {},
    goMobileDoor: () => {},
  });

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useEffect(() => {
    const sec = secRef.current;
    const wall = wallRef.current;
    const doorsEl = doorsRef.current;
    const dinfo = dinfoRef.current;
    const badge = cursorRef.current;
    if (!sec || !wall || !doorsEl || !dinfo || !badge) return;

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
    if (!reduced && window.innerWidth > 780 && sec.getBoundingClientRect().top > window.innerHeight * 0.88) {
      sec.classList.add("pre");
      io = new IntersectionObserver(
        (es) => {
          if (!es.some((e) => e.isIntersecting)) return;
          sec.classList.add("in");
          requestAnimationFrame(() => sec.classList.remove("pre"));
          io?.disconnect();
        },
        { threshold: 0.02 },
      );
      io.observe(wall);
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

    const syncDesktopPointer = (hit: number, e?: PointerEvent) => {
      if (busy) {
        showBadge(false);
        setHover(-1);
        return;
      }
      setHover(hit);
      if (hit >= 0) {
        if (e) place(e);
        showBadge(true);
        doors.forEach((d, idx) => d.s.set(idx === hit ? 0.32 : 0));
      } else {
        showBadge(false);
        doors.forEach((d) => d.s.set(0));
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && over) showBadge(false);
      if (!canHover || e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      syncDesktopPointer(under(e.target as Element), e);
    };

    let mobileMetrics = {
      visibleW: 1,
      maxShift: 0,
      travel: 1,
      unitCenters: units.map(() => 0),
    };

    const measureMobile = () => {
      if (window.innerWidth > 780) return;
      const style = getComputedStyle(wall);
      const padL = parseFloat(style.paddingLeft) || 0;
      const padR = parseFloat(style.paddingRight) || 0;
      const visibleW = Math.max(1, wall.clientWidth - padL - padR);
      const maxShift = Math.max(0, doorsEl.scrollWidth - visibleW);
      const travel = Math.max(1, sec.offsetHeight - wall.clientHeight);
      const unitCenters = units.map((u) => u.offsetLeft + u.offsetWidth / 2);
      mobileMetrics = { visibleW, maxShift, travel, unitCenters };
    };

    let mobileRaf = 0;
    let glideRaf = 0;
    let manualShift: number | null = null;
    let currentShift = 0;
    let manualLockScrollY = 0;
    let dragSuppressUntil = 0;

    const applyShift = (shift: number, visibleW: number, unitCenters: number[]) => {
      currentShift = shift;
      doorsEl.style.transform = `translate3d(${(-shift).toFixed(1)}px, 0, 0)`;
      let best = 0;
      let bestDist = Infinity;
      const viewCenter = shift + visibleW / 2;
      for (let idx = 0; idx < unitCenters.length; idx++) {
        const d = Math.abs(unitCenters[idx] - viewCenter);
        if (d < bestDist) {
          bestDist = d;
          best = idx;
        }
      }
      setMobileDoor(best);
      return best;
    };

    const syncMobileScroll = () => {
      if (window.innerWidth > 780) {
        if (doorsEl.style.transform) doorsEl.style.transform = "";
        manualShift = null;
        return;
      }
      if (busy) return;
      const sr = sec.getBoundingClientRect();
      const { visibleW, maxShift, travel, unitCenters } = mobileMetrics;
      const p = Math.min(1, Math.max(0, -sr.top / travel));
      if (p < 0.04) {
        manualShift = null;
      }
      if (manualShift !== null) {
        if (Math.abs(window.scrollY - manualLockScrollY) > 16) {
          manualShift = null;
        } else {
          return;
        }
      }
      applyShift(p * maxShift, visibleW, unitCenters);
    };

    const goMobileDoor = (idx: number) => {
      const clampedIdx = Math.max(0, Math.min(units.length - 1, idx));
      if (!units[clampedIdx]) return;
      const { visibleW, maxShift, unitCenters } = mobileMetrics;
      const targetShift = Math.min(maxShift, Math.max(0, unitCenters[clampedIdx] - visibleW / 2));
      manualShift = targetShift;
      manualLockScrollY = window.scrollY;
      setMobileDoor(clampedIdx);
      cancelAnimationFrame(glideRaf);
      const start = currentShift;
      const t0 = performance.now();
      const dur = reduced ? 1 : 380;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - t, 3);
        applyShift(start + (targetShift - start) * e, visibleW, unitCenters);
        if (t < 1) glideRaf = requestAnimationFrame(step);
      };
      glideRaf = requestAnimationFrame(step);
    };

    // Direct touch horizontal scroll/swipe across doors on mobile
    let touchActive = false;
    let touchAxis: "none" | "x" | "y" = "none";
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartShift = 0;
    let touchLastX = 0;
    let touchLastT = 0;
    let touchVx = 0;

    const onTouchStart = (e: TouchEvent) => {
      if (window.innerWidth > 780 || busy || e.touches.length !== 1) return;
      if ((e.target as Element | null)?.closest?.(".doors-manual")) return;
      const t = e.touches[0];
      cancelAnimationFrame(glideRaf);
      touchActive = true;
      touchAxis = "none";
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchStartShift = currentShift;
      touchLastX = t.clientX;
      touchLastT = performance.now();
      touchVx = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchActive || window.innerWidth > 780 || busy || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;

      if (touchAxis === "none") {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        touchAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }

      if (touchAxis === "y") {
        touchActive = false;
        return;
      }

      e.preventDefault();
      const now = performance.now();
      const dt = Math.max(8, now - touchLastT);
      touchVx = (t.clientX - touchLastX) / dt;
      touchLastX = t.clientX;
      touchLastT = now;

      const { visibleW, maxShift, unitCenters } = mobileMetrics;
      const nextShift = Math.min(maxShift, Math.max(0, touchStartShift - dx));
      manualShift = nextShift;
      manualLockScrollY = window.scrollY;
      applyShift(nextShift, visibleW, unitCenters);
    };

    const onTouchEnd = () => {
      if (!touchActive) return;
      const wasHorizontal = touchAxis === "x";
      touchActive = false;
      touchAxis = "none";
      if (!wasHorizontal) return;

      dragSuppressUntil = performance.now() + 260;
      const { visibleW, maxShift, unitCenters } = mobileMetrics;
      const projected = Math.min(maxShift, Math.max(0, currentShift - touchVx * 180));
      let nearest = 0;
      let bestDist = Infinity;
      const projCenter = projected + visibleW / 2;
      for (let idx = 0; idx < unitCenters.length; idx++) {
        const d = Math.abs(unitCenters[idx] - projCenter);
        if (d < bestDist) {
          bestDist = d;
          nearest = idx;
        }
      }
      goMobileDoor(nearest);
    };

    wall.addEventListener("touchstart", onTouchStart, { passive: true });
    wall.addEventListener("touchmove", onTouchMove, { passive: false });
    wall.addEventListener("touchend", onTouchEnd, { passive: true });
    wall.addEventListener("touchcancel", onTouchEnd, { passive: true });

    const onScroll = () => {
      if (canHover && px >= 0 && !busy) {
        syncDesktopPointer(under(document.elementFromPoint(px, py)));
      }
      cancelAnimationFrame(mobileRaf);
      mobileRaf = requestAnimationFrame(syncMobileScroll);
    };

    const clearDesktopHover = () => {
      px = -1;
      py = -1;
      showBadge(false);
      setHover(-1);
      if (!busy) doors.forEach((d) => d.s.set(0));
    };

    const onVisibility = () => {
      if (document.hidden) clearDesktopHover();
    };

    const roMobile = new ResizeObserver(() => {
      measureMobile();
      syncMobileScroll();
    });
    roMobile.observe(sec);
    roMobile.observe(wall);
    roMobile.observe(doorsEl);
    measureMobile();
    syncMobileScroll();

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", clearDesktopHover);
    document.addEventListener("visibilitychange", onVisibility);
    root.addEventListener("pointerleave", clearDesktopHover);

    const cleanups: (() => void)[] = [];
    doors.forEach((d, i) => {
      if (!d.way) return;
      const enterH = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || busy) return;
        px = e.clientX;
        py = e.clientY;
        syncDesktopPointer(i, e);
      };
      const leaveH = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const related = e.relatedTarget as Element | null;
        const nextHit = related ? under(related) : -1;
        syncDesktopPointer(nextHit);
      };
      const focusH = () => {
        if (!busy && canHover && d.way?.matches(":focus-visible")) setHover(i);
      };
      const blurH = () => {
        if (px < 0 || under(document.elementFromPoint(px, py)) !== i) setHover(-1);
      };
      const clickH = () => {
        if (performance.now() < dragSuppressUntil) return;
        enter(i);
      };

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
      const target =
        e.target instanceof Element ? e.target : (e.target as Node | null)?.parentElement;
      if (target?.closest(".roomv")) return;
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
      let top = sec.getBoundingClientRect().top + window.scrollY;
      if (window.innerWidth <= 780 && units[i]) {
        measureMobile();
        const { visibleW, maxShift, travel, unitCenters } = mobileMetrics;
        const center = unitCenters[i];
        const shift = Math.min(maxShift, Math.max(0, center - visibleW / 2));
        const p = maxShift > 0 ? shift / maxShift : 0;
        top += p * travel;
      }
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
        syncMobileScroll();
        enter(i);
      };
      requestAnimationFrame(settle);
    };

    const onDoor = (e: Event) => openDoor((e as CustomEvent<number>).detail);
    window.addEventListener("studio:door", onDoor);
    api.current = { openDoor, leave, goMobileDoor };

    return () => {
      io?.disconnect();
      roMobile.disconnect();
      sec.classList.remove("pre");
      timers.forEach(window.clearTimeout);
      cancelAnimationFrame(walkRaf);
      cancelAnimationFrame(mobileRaf);
      cancelAnimationFrame(glideRaf);
      doors.forEach((d) => d.s.stop());
      cleanups.forEach((f) => f());
      wall.removeEventListener("touchstart", onTouchStart);
      wall.removeEventListener("touchmove", onTouchMove);
      wall.removeEventListener("touchend", onTouchEnd);
      wall.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", clearDesktopHover);
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointerleave", clearDesktopHover);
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
            Builds behind every door
          </h2>
          <p className="display paint" aria-hidden="true">
            Builds
            <br />
            behind doors
          </p>

          <div ref={dinfoRef} className="dinfo" aria-live="polite">
            <span className="mono dinfo-tag">{r.statusTag}</span>
            <h3>{r.title}</h3>
            <p className="dinfo-summary">{r.summary}</p>
          </div>

          <ul ref={doorsRef} className="doors doors-five">
            {rooms.map((room, i) => (
              <li
                key={room.id}
                id={room.id}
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

                      <span className="door-shade" />
                    </span>
                    <span className="sill" />
                  </span>
                </button>
                <div className="door-caption">
                  <strong>{room.title}</strong>
                </div>
              </li>
            ))}
          </ul>
          <div className="doors-manual" role="group" aria-label="Door navigation">
            <button
              type="button"
              className="doors-manual-btn"
              aria-label="Previous door"
              disabled={mobileDoor <= 0}
              onClick={() => api.current.goMobileDoor(mobileDoor - 1)}
            >
              ‹
            </button>
            <div className="doors-manual-dots">
              {rooms.map((rm, idx) => (
                <button
                  key={rm.id}
                  type="button"
                  className={`doors-manual-dot ${mobileDoor === idx ? "is-active" : ""}`}
                  style={{ "--dot-color": rm.door } as React.CSSProperties}
                  aria-label={rm.title}
                  aria-pressed={mobileDoor === idx}
                  onClick={() => api.current.goMobileDoor(idx)}
                />
              ))}
            </div>
            <button
              type="button"
              className="doors-manual-btn"
              aria-label="Next door"
              disabled={mobileDoor >= rooms.length - 1}
              onClick={() => api.current.goMobileDoor(mobileDoor + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      <div ref={cursorRef} className="door-cursor" aria-hidden="true">
        Enter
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
      tag: "Concept",
      title: room.title,
      body: room.plainDescription,
      meta: "Core",
      points: undefined,
      tags: undefined,
      action: undefined,
    },
    {
      num: "02",
      tag: "Flow",
      title: "Architecture",
      body: undefined,
      points: room.points,
      meta: "Offline",
      tags: undefined,
      action: undefined,
    },
    {
      num: "03",
      tag: "Stack",
      title: room.tech.slice(0, 2).join(" & "),
      body: "Lightweight runtimes with minimal external dependencies.",
      tags: room.tech,
      points: undefined,
      meta: "Runtime",
      action: undefined,
    },
    {
      num: "04",
      tag: "Context",
      title: ctx.title,
      body: ctx.body,
      points: undefined,
      tags: undefined,
      meta: "Kathmandu",
      action: undefined,
    },
    {
      num: "05",
      tag: "Access",
      title: room.statusTag,
      body: "Built in Kathmandu for speed and reliability.",
      points: undefined,
      tags: undefined,
      meta: "Rajbin",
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
              <span>Visit</span>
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
              <span>GitHub</span>
              <Arrow size={16} />
            </a>
          ) : (
            <div
              className="mono text-[clamp(11px,3cqw,14px)] tracking-[0.12em] py-[2cqw] px-[4cqw] rounded-full inline-block font-semibold"
              style={{
                background: "color-mix(in srgb, var(--step-ink, #fafafa) 10%, transparent)",
                border: "1px solid color-mix(in srgb, var(--step-ink, #fafafa) 20%, transparent)",
                color: "var(--step-ink, #fafafa)",
              }}
            >
              Soon
            </div>
          )}
        </div>
      ),
    },
  ];

  const cardAccent = isLightDoor(room.door)
    ? room.door
    : `color-mix(in srgb, ${room.door} 62%, #ffffff)`;

  return stepsData.map((s, idx) => ({
    label: `${s.num} — ${s.title}: ${s.body || ""}`,
    tint,
    tintInk,
    content: (
      <div
        className="h-full w-full rounded-[var(--radius)] flex flex-col justify-between [container-type:inline-size]"
        style={
          {
            "--step-ink": "#fafafa",
            "--step-mute": "rgba(250, 250, 252, 0.78)",
            "--step-accent": cardAccent,
            "--step-track": "rgba(255, 255, 255, 0.16)",
            background: `linear-gradient(155deg, color-mix(in srgb, ${room.door} 44%, #141418) 0%, color-mix(in srgb, ${room.door} 20%, #0b0b0e) 100%)`,
            border: `1px solid color-mix(in srgb, ${room.door} 55%, rgba(255, 255, 255, 0.14))`,
            boxShadow: `inset 0 1px 0 color-mix(in srgb, ${room.door} 40%, rgba(255, 255, 255, 0.22))`,
            padding: "clamp(24px, 6cqw, 46px)",
          } as React.CSSProperties
        }
      >
        <div>
          <div className="flex items-start justify-between gap-4">
            <span
              className="text-[clamp(48px,14cqw,86px)] font-light leading-[0.8] tracking-[-0.06em] font-mono"
              style={{ color: "var(--step-accent)" }}
            >
              {s.num}
            </span>
            <span
              className="mt-2 text-[clamp(11px,3cqw,14px)] font-mono font-semibold tracking-[0.14em] uppercase rounded-full px-[3cqw] py-[1.1cqw]"
              style={{
                background: `color-mix(in srgb, ${room.door} 28%, rgba(255, 255, 255, 0.06))`,
                border: `1px solid color-mix(in srgb, ${room.door} 55%, rgba(255, 255, 255, 0.14))`,
                color: "var(--step-ink)",
              }}
            >
              {s.tag}
            </span>
          </div>

          <h3
            className="mt-[4cqw] text-[clamp(26px,6.8cqw,44px)] font-bold leading-[1.12] tracking-[-0.035em]"
            style={{ color: "var(--step-ink)" }}
          >
            {s.title}
          </h3>

          {s.body && (
            <p
              className="mt-[3cqw] text-[clamp(15px,3.6cqw,22px)] leading-[1.6] font-normal"
              style={{ color: "var(--step-mute)" }}
            >
              {s.body}
            </p>
          )}

          {s.points && (
            <ul className="mt-[3cqw] space-y-[2.2cqw]">
              {s.points.map((pt) => (
                <li
                  key={pt}
                  className="relative pl-[4.2cqw] text-[clamp(14px,3.4cqw,20px)] leading-[1.52]"
                  style={{ color: "var(--step-mute)" }}
                >
                  <span
                    className="absolute left-0 font-bold"
                    style={{ color: "var(--step-accent)" }}
                  >
                    →
                  </span>
                  {pt}
                </li>
              ))}
            </ul>
          )}

          {s.tags && (
            <div className="mt-[4cqw] flex flex-wrap gap-[2cqw]">
              {s.tags.map((t, tidx) => (
                <span
                  key={t}
                  className="rounded-lg px-[3cqw] py-[1.3cqw] text-[clamp(12px,3cqw,16px)] font-semibold"
                  style={{
                    background:
                      tidx < 2
                        ? `color-mix(in srgb, ${room.door} 34%, rgba(255, 255, 255, 0.06))`
                        : "rgba(255, 255, 255, 0.08)",
                    border: `1px solid ${
                      tidx < 2
                        ? `color-mix(in srgb, ${room.door} 55%, rgba(255, 255, 255, 0.18))`
                        : "rgba(255, 255, 255, 0.16)"
                    }`,
                    color: "var(--step-ink)",
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}

          {s.action}
        </div>

        <div className="mt-[5cqw] pt-[3.2cqw] flex items-center justify-between border-t border-[rgba(255,255,255,0.14)]">
          <span
            className="text-[clamp(11px,2.8cqw,14px)] font-mono tracking-[0.14em] uppercase font-medium"
            style={{ color: "var(--step-mute)" }}
          >
            {s.meta}
          </span>
          <span className="flex gap-[1.4cqw] w-[32cqw]">
            {[0, 1, 2, 3, 4].map((j) => (
              <span
                key={j}
                className="h-[1cqw] flex-1 rounded-full transition-colors duration-300"
                style={{
                  background:
                    j <= idx
                      ? "var(--step-accent)"
                      : "var(--step-track)",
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
    const dialog = roomvRef.current;
    if (!dialog) return;

    const backgroundNodes = Array.from(
      document.querySelectorAll<HTMLElement>("header.header, main, .cord, .to-top, .door-cursor"),
    );
    const prevInert = backgroundNodes.map((el) => el.inert);
    backgroundNodes.forEach((el) => {
      el.inert = true;
    });

    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.getClientRects().length > 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const focusables = getFocusable();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      backgroundNodes.forEach((el, idx) => {
        el.inert = prevInert[idx];
      });
    };
  }, []);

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

  return createPortal(
    <div
      ref={roomvRef}
      className={`roomv ${entered ? "is-in" : ""} ${closing ? "is-closing" : ""}`}
      style={
        {
          "--door-tint": room.door,
        } as React.CSSProperties
      }
      role="dialog"
      aria-modal="true"
      aria-label={room.title}
      data-lenis-prevent
      onClick={onBackdrop}
    >
      <header className="room-nav">
        <button ref={backRef} type="button" className="roomv-chip" onClick={onBack}>
          <span style={{ display: "inline-flex", transform: "scaleX(-1)" }}>
            <Arrow size={14} />
          </span>
          <span>Back</span>
        </button>

        <div className="room-nav-right">
          <span className="room-door-num mono">
            {String(index + 1).padStart(2, "0")}/{String(rooms.length).padStart(2, "0")}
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
              <span>Visit</span>
              <Arrow size={14} />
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
              <span>Soon</span>
            </span>
          )}
        </div>
      </header>

      <div className="room-stack-container" onClick={onBackdrop}>
        <StepStack
          steps={steps}
          marquee={room.title.toUpperCase()}
          length={3.2}
          aspect={1.0}
          radius={26}
          tint={room.door}
          tintInk={tintInk}
          bounce={0.25}
          marqueeClassName="text-[clamp(4.6rem,13vw,12.5rem)] leading-none font-black tracking-[-0.04em] text-black/30 select-none pointer-events-none"
        />
      </div>

      <div className="room-outro">
        <p className="mono text-[12px] tracking-[0.16em] uppercase text-zinc-900 font-bold">
          Next
        </p>
        <button type="button" className="room-outro-next" onClick={onNext}>
          <span>{next.title}</span>
          <Arrow size={26} />
        </button>
        <div className="mt-8">
          <button type="button" className="room-outro-back" onClick={onBack}>
            Back
          </button>
        </div>
      </div>

      <div className="roomv-veil" aria-hidden="true" />
    </div>,
    document.body,
  );
}
