"use client";

import { useCallback, useEffect } from "react";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;

/**
 * Runs `load` once, on the visitor's first interaction or after 5 seconds, whichever comes
 * first. Third-party scripts loaded with the page added ~200 ms of main-thread blocking each
 * on phones; this keeps them off the first render.
 */
function useDeferredLoad(load: () => void) {
  useEffect(() => {
    let done = false;
    let timer = 0;
    const run = () => {
      window.clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, run));
      if (done) return;
      done = true;
      load();
    };
    timer = window.setTimeout(run, 5000);
    EVENTS.forEach((e) => window.addEventListener(e, run, { once: true, passive: true }));
    return () => {
      window.clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, run));
    };
  }, [load]);
}

function addHeadScript(src: string, attrs: Record<string, string> = {}) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  for (const [k, v] of Object.entries(attrs)) script.setAttribute(k, v);
  document.head.appendChild(script);
}

/**
 * Google Analytics. Trade-off: someone who leaves within 5 seconds without touching the page
 * isn't counted.
 */
export function Analytics({ id }: { id: string }) {
  useDeferredLoad(
    useCallback(() => {
      if (window.gtag) return;
      window.dataLayer = window.dataLayer || [];
      // gtag must push the `arguments` object itself, not an array copy.
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", id);
      addHeadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
    }, [id]),
  );
  return null;
}

/**
 * Travelpayouts affiliate script (turns travel links into affiliate links). Trade-off: a link
 * tapped before any scroll or other interaction may not be converted for that one click.
 */
export function TravelpayoutsScript() {
  useDeferredLoad(loadTravelpayouts);
  return null;
}

function loadTravelpayouts() {
  addHeadScript("https://emrld.ltd/NjE1Mzc0.js?t=615374", { "data-cmp-ab": "2" });
}

