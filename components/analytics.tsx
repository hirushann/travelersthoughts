"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;

/**
 * Google Analytics, loaded on the visitor's first interaction or after 5 seconds, whichever
 * comes first. gtag.js is ~600 KB of script; loading it with the page added ~200 ms of
 * main-thread blocking on phones. Trade-off: someone who leaves within 5 seconds without
 * touching the page isn't counted.
 */
export function Analytics({ id }: { id: string }) {
  useEffect(() => {
    let timer = 0;
    const load = () => {
      window.clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, load));
      if (window.gtag) return;
      window.dataLayer = window.dataLayer || [];
      // gtag must push the `arguments` object itself, not an array copy.
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", id);
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(script);
    };
    timer = window.setTimeout(load, 5000);
    EVENTS.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    return () => {
      window.clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, load));
    };
  }, [id]);
  return null;
}
