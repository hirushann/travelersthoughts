"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "tt-snow-off";

/** Visitor's local date between 1 December and 6 January. */
function isSnowSeason(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

type Flake = { x: number; y: number; r: number; speed: number; sway: number; phase: number; alpha: number };

/**
 * Light seasonal snowfall over the page. Runs only in the festive season, never for visitors
 * who prefer reduced motion, starts after the page has loaded (so it adds nothing to the first
 * render), pauses in background tabs, and can be switched off with the button (remembered).
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // null until we know on the client whether snow applies, so server and client HTML match.
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isSnowSeason() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser-only state once
    setEnabled(localStorage.getItem(STORAGE_KEY) !== "1");
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    // Dark theme: plain white. Light theme: white with a faint blue-grey edge, so flakes show on
    // the cream background and still look like snow over photos.
    let outlined = false;
    const setColour = () => (outlined = !dark.matches);
    setColour();

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    const make = (y?: number): Flake => {
      const r = 1 + Math.random() * Math.random() * 3.2; // mostly small, a few big
      return {
        x: Math.random() * w,
        y: y ?? Math.random() * h,
        r,
        speed: 0.25 + r * 0.22,
        sway: 0.3 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.45,
      };
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(30, w / 14)));
      flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(make());
    };

    let raf = 0;
    let last = 0;
    let t = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 16.7, 3); // frames at 60 fps, capped after stalls
      last = now;
      t += dt * 0.012;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.x += Math.sin(t + f.phase) * f.sway * 0.35 * dt;
        if (f.y - f.r > h) Object.assign(f, make(-f.r * 2));
        if (f.x > w + 5) f.x = -5;
        else if (f.x < -5) f.x = w + 5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${outlined ? Math.min(1, f.alpha + 0.4) : f.alpha})`;
        ctx.fill();
        if (outlined) {
          ctx.strokeStyle = `rgba(95,125,160,${Math.min(0.85, f.alpha + 0.3)})`;
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    // Begin a moment after the page has loaded, then fade in.
    let timer = 0;
    const begin = () => {
      timer = window.setTimeout(() => {
        resize();
        start();
        setVisible(true);
      }, 1500);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    dark.addEventListener("change", setColour);
    return () => {
      stop();
      window.clearTimeout(timer);
      window.removeEventListener("load", begin);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      dark.removeEventListener("change", setColour);
      setVisible(false);
    };
  }, [enabled]);

  if (enabled === null) return null;

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    if (next) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, "1");
  };

  return (
    <>
      {enabled && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-30 h-full w-full transition-opacity duration-1000 ${visible ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={enabled}
        title={enabled ? "Turn snow off" : "Turn snow on"}
        className="fixed bottom-4 left-4 z-40 grid size-10 place-items-center rounded-full border border-line bg-surface/90 text-muted shadow-sm backdrop-blur transition hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="sr-only">{enabled ? "Turn snow off" : "Turn snow on"}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.6 10.3l3.4-.9-.9-3.4M20.4 13.7l-3.4.9.9 3.4M6.1 18l.9-3.4-3.4-.9M17.9 6l-.9 3.4 3.4.9" />
          {!enabled && <path d="M4 4l16 16" strokeWidth="2" />}
        </svg>
      </button>
    </>
  );
}
