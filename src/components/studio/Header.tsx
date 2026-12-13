import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { profile, rooms } from "./data";

type NavItem = { label: string; href?: string; door?: number; external?: boolean };

const desktopNav: NavItem[] = [
  { label: "Home", href: "#top" },
  { label: "Builds", href: "#work" },
  { label: "Story", href: "#story" },
  { label: "Contact", href: "#contact" },
  { label: "GitHub", href: profile.links[0].href, external: true },
  { label: "LinkedIn", href: profile.links[1].href, external: true },
];

const drawerNav: NavItem[] = [
  { label: "Home", href: "#top" },
  { label: "Builds", href: "#work" },
  ...rooms.map((r, i) => ({ label: r.title, door: i })),
  { label: "Story", href: "#story" },
  { label: "Contact", href: "#contact" },
];

export function useClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const first = window.setTimeout(() => setNow(new Date()), 0);
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  if (!now) return { time: "--:--", date: "" };

  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: profile.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(now)
    .replace(/\s/g, "")
    .toLowerCase();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: profile.timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { time, date: `${get("day")} ${get("month")}, ${get("year")}` };
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState("#top");
  const lenis = useLenis();
  const { time, date } = useClock();
  const compactRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dropRef.current) dropRef.current.inert = !open;
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(`#${e.target.id}`);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );

    ["top", "work", "story", "contact"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = compactRef.current;
    const btn = el?.querySelector("button");
    if (!el || !btn) return;
    const measure = () => el.style.setProperty("--pill-w", `${btn.offsetWidth}px`);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(btn);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!compactRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const go = (item: NavItem) => {
    setOpen(false);
    if (item.door !== undefined) {
      window.dispatchEvent(new CustomEvent("studio:door", { detail: item.door }));
    } else if (item.href === "#top") {
      if (lenis) lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (item.href) {
      if (lenis) lenis.scrollTo(item.href, { offset: -60 });
      else document.querySelector(item.href)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const isCurrent = (item: NavItem) => !item.external && (item.door !== undefined ? current === "#work" : current === item.href);

  const renderLinks = (items: NavItem[], cls: string) =>
    items.map((item, i) => (
      <li key={item.label} style={{ "--i": i } as React.CSSProperties}>
        {item.external ? (
          <a href={item.href} className={cls} target="_blank" rel="noopener noreferrer">
            <span>{item.label}</span>
          </a>
        ) : (
          <a
            href={item.href ?? "#work"}
            className={cls}
            aria-current={isCurrent(item) && item.door === undefined ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              go(item);
            }}
          >
            <span>{item.label}</span>
          </a>
        )}
      </li>
    ));

  return (
    <header className={`header ${scrolled ? "is-scrolled" : ""}`}>
      <div className="wrap">
        <a
          href="#top"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            go({ label: "Home", href: "#top" });
          }}
        >
          {profile.name}
        </a>

        <nav className="nav" aria-label="Primary">
          <ul>{renderLinks(desktopNav, "nav-link")}</ul>
        </nav>

        <div ref={compactRef} className={`nav-compact ${open ? "is-open" : ""}`}>
          <button
            type="button"
            className="pill menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="nav-drop"
          >
            <span className="burger" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="menu-word">{open ? "Close" : "Menu"}</span>
          </button>

          <div ref={dropRef} id="nav-drop" className="nav-drop" aria-hidden={!open}>
            <ul>{renderLinks(drawerNav, "drop-link")}</ul>
            <div className="drop-foot mono">
              <a href={`mailto:${profile.email}`}>Email</a>
              {profile.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <p className="pill clock" aria-label={`Local time in Kathmandu: ${time}`}>
          <span className="clock-label">Kathmandu</span>
          <b>{time}</b>
          <span className="sep" aria-hidden="true" />
          <span className="clock-date">{date}</span>
        </p>
      </div>
    </header>
  );
}
