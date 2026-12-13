import { useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { profile, rooms } from "./data";
import { Arrow } from "./Hero";
import { useClock } from "./Header";

export function Contact() {
  const { time } = useClock();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const github = profile.links[0];
  const linkedin = profile.links[1];

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <div className="reveal">
          <p className="eyebrow">Contact</p>
          <h2 id="contact-title" className="display">
            Got a problem?
            <span className="dim">Let&apos;s build.</span>
          </h2>
        </div>

        <div className="contact-grid">
          <div className="contact-copy reveal">
            <p className="contact-lead">
              Local systems, offline tools, and web builds.
            </p>

            <div className="hero-actions">
              <a href={`mailto:${profile.email}`} className="btn btn-dark">
                Email
                <span className="btn-arrow">
                  <Arrow />
                </span>
              </a>
              <a
                href={linkedin.href}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
              >
                LinkedIn
              </a>
              <a
                href={github.href}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
              >
                GitHub
              </a>
            </div>
          </div>

          <div className="contact-deck reveal">
            <div className="deck-card deck-email">
              <div className="deck-top">
                <span className="mono">Inbox</span>
                <button type="button" className="copy-chip mono" onClick={copyEmail}>
                  {copiedEmail ? (
                    <>
                      <Check size={12} /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={12} /> Copy
                    </>
                  )}
                </button>
              </div>
              <a href={`mailto:${profile.email}`} className="deck-value">
                <Mail size={16} aria-hidden="true" />
                <span>{profile.email}</span>
              </a>
              <p className="deck-sub">
                Alt: <a href={`mailto:${profile.secondaryEmail}`}>{profile.secondaryEmail}</a>
              </p>
            </div>

            <div className="deck-split">
              <a
                href={linkedin.href}
                target="_blank"
                rel="noopener noreferrer"
                className="deck-card deck-link"
              >
                <span className="mono">LinkedIn</span>
                <strong>Rajbin Karki</strong>
                <span className="deck-meta">Connect ↗</span>
              </a>
              <a
                href={github.href}
                target="_blank"
                rel="noopener noreferrer"
                className="deck-card deck-link"
              >
                <span className="mono">GitHub</span>
                <strong>@Rajbin-1</strong>
                <span className="deck-meta">Repos ↗</span>
              </a>
            </div>
          </div>
        </div>

        <footer className="footer">
          <div className="footer-cols">
            <div>
              <h3 className="mono">Builds</h3>
              <ul className="footer-rooms">
                {rooms.map((r, i) => (
                  <li key={r.id}>
                    <a
                      href={`#${r.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        window.dispatchEvent(new CustomEvent("studio:door", { detail: i }));
                      }}
                    >
                      {r.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mono">Pages</h3>
              <ul>
                <li>
                  <a href="#top">Home</a>
                </li>
                <li>
                  <a href="#work">Builds</a>
                </li>
                <li>
                  <a href="#story">Story</a>
                </li>
                <li>
                  <a href="#contact">Contact</a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mono">Links</h3>
              <ul>
                {profile.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer">
                      {l.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a href={`mailto:${profile.email}`}>{profile.email}</a>
                </li>
                <li>
                  <a href={`mailto:${profile.secondaryEmail}`}>{profile.secondaryEmail}</a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mono">Info</h3>
              <ul>
                <li>{profile.org}</li>
                <li>{profile.place}</li>
                <li>{time}</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {profile.name}
            </span>
            <a href="#top">Top ↑</a>
          </div>

          <p className="footer-sign" aria-hidden="true">
            {profile.name}
          </p>
        </footer>
      </div>
    </section>
  );
}
