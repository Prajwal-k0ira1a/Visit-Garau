"use client";
import { useEffect, useState } from "react";
import type React from "react";
import "./gallery-loader.css";

const HOLD_MS = 2800; // the intro plays for at least this long

/**
 * Brand intro shown every time the homepage loads or reloads: a short line,
 * a thin rule that draws itself, and the Visit Garau logo. It waits for the page to load
 * (and the hero room, at most 10 s), then lifts away. With reduced motion it appears without animation.
 */
export function GalleryLoader() {
  const [phase, setPhase] = useState<"in" | "out" | "gone">("in");

  useEffect(() => {
    document.documentElement.classList.add("vg-loading");
    const started = performance.now();
    let leaveTimer = 0,
      goneTimer = 0;
    const leave = () => {
      const wait = Math.max(0, HOLD_MS - (performance.now() - started));
      leaveTimer = window.setTimeout(() => {
        setPhase("out");
        goneTimer = window.setTimeout(() => {
          setPhase("gone");
          document.documentElement.classList.remove("vg-loading");
        }, 900);
      }, wait);
    };
    // Wait for the page AND the hero room; never longer than 10 s on a slow connection.
    let pageReady = document.readyState === "complete";
    let heroReady =
      !document.querySelector("[data-hero-room]") ||
      !!(window as Window & { __vgHeroReady?: boolean }).__vgHeroReady;
    let left = false;
    const maybeLeave = () => {
      if (!left && pageReady && heroReady) {
        left = true;
        window.clearTimeout(safety);
        leave();
      }
    };
    const safety = window.setTimeout(() => {
      if (!left) {
        left = true;
        leave();
      }
    }, 10000);
    const onLoad = () => {
      pageReady = true;
      maybeLeave();
    };
    const onHero = () => {
      heroReady = true;
      maybeLeave();
    };
    window.addEventListener("vg:hero-ready", onHero);
    if (pageReady) maybeLeave();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      window.clearTimeout(safety);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(goneTimer);
      window.removeEventListener("load", onLoad);
      window.removeEventListener("vg:hero-ready", onHero);
      document.documentElement.classList.remove("vg-loading");
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <div
      className={`vg-intro${phase === "out" ? " is-out" : ""}`}
      role="status"
      aria-label="Loading Visit Garau"
    >
      <IntroMark />
    </div>
  );
}

/** The words type themselves in, one letter at a time, after the rule appears. */
const TYPED_LINES = ["See inside", "before you go"];
const TYPE_START_MS = 450,
  TYPE_STEP_MS = 55,
  LINE_PAUSE_MS = 160;
function typeDelay(row: number, index: number) {
  const before = TYPED_LINES.slice(0, row).reduce(
    (sum, line) => sum + line.length * TYPE_STEP_MS + LINE_PAUSE_MS,
    0,
  );
  return TYPE_START_MS + before + index * TYPE_STEP_MS;
}

/** The welcome mark itself: words, a drawn rule, the logo. Shared by every loading screen. */
function IntroMark() {
  return (
    <div className="vg-intro__row" aria-hidden="true">
      <p className="vg-intro__words">
        {TYPED_LINES.map((line, row) => (
          <span key={line} className="vg-intro__line">
            {Array.from(line).map((char, i) => {
              const last = row === TYPED_LINES.length - 1 && i === line.length - 1;
              return (
                <span
                  key={i}
                  className={`vg-intro__char${last ? " is-last" : ""}`}
                  style={{ "--d": `${typeDelay(row, i)}ms` } as React.CSSProperties}
                >
                  {char === " " ? "\u00A0" : char}
                </span>
              );
            })}
          </span>
        ))}
      </p>
      <span className="vg-intro__rule" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="vg-intro__logo" src="/brand/wordmark-ink.png" alt="" />
    </div>
  );
}

/**
 * The same intro as a plain loading screen: for page loads (app/loading.tsx) and workspaces that
 * are still getting ready. It disappears when the content replaces it.
 */
export function BrandLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="vg-intro" role="status" aria-label={label}>
      <IntroMark />
    </div>
  );
}
