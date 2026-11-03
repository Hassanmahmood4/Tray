"use client";

import { useEffect } from "react";
import { TrayMark } from "@/components/tray-mark";

/*
  The loader: the Tray menu bar icon in the middle of the aluminum page, catching
  paper screenshots with the app's drop-and-settle. It plays on every full page
  load, then the icon flies into the header logo and the website comes in.

  LOADER_SCRIPT (inlined at the top of <body>) adds `tray-loading` to <html>
  before anything paints, so the loader is the first thing on screen; the loader
  itself is plain CSS. It stays for two catches, or longer if the page is still
  loading. A click or key press skips it. If the page's JavaScript never runs,
  the script clears the loader after a few seconds so the site is never stuck behind it.
*/
// Two catches of the paper (the CSS loop is 0.9s).
const MIN_SHOWN_MS = 1800;
const HANDOFF_MS = 520;
const FAILSAFE_MS = 6000;

// A refresh always starts at the top, on the hero: the browser's scroll memory is off and
// any #section jump is dropped from the address before the page lays out.
export const LOADER_SCRIPT = `(function(){var d=document.documentElement;d.classList.add("tray-loading");window.__trayShownAt=performance.now();
try{if("scrollRestoration" in history)history.scrollRestoration="manual";if(location.hash)history.replaceState(history.state,"",location.pathname+location.search)}catch(e){}window.scrollTo(0,0);
setTimeout(function(){if(!window.__trayReady)d.classList.remove("tray-loading")},${FAILSAFE_MS})})()`;

declare global {
  interface Window {
    __trayReady?: boolean;
    __trayShownAt?: number;
  }
}

export function PageLoader() {
  useEffect(() => {
    window.__trayReady = true;
    // Again once the page is laid out, in case anything moved it.
    window.scrollTo(0, 0);
    const root = document.documentElement;
    if (!root.classList.contains("tray-loading")) return;

    let done = false;
    const finish = (skip: boolean) => {
      if (done) return;
      done = true;
      window.removeEventListener("pointerdown", onSkip);
      window.removeEventListener("keydown", onSkip);
      const icon = document.querySelector<HTMLElement>(".tray-loader-icon");
      const logo = document.querySelector<HTMLElement>("[data-tray-logo]");
      const bg = document.querySelector<HTMLElement>(".tray-loader-bg");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      // Hand off to the header: the icon flies into the logo while the aluminum cover fades.
      // The hero's entrance starts at the same moment; the header logo stays hidden until
      // the icon lands on it, so there is only ever one.
      if (!skip && !reduced && icon && logo && bg) {
        const a = icon.getBoundingClientRect();
        const b = logo.getBoundingClientRect();
        // The header is still at the start of its slide-in; aim for where it settles.
        const header = logo.closest("header");
        const ty = header ? new DOMMatrixReadOnly(getComputedStyle(header).transform).m42 : 0;
        const dx = b.left + b.width / 2 - (a.left + a.width / 2);
        const dy = b.top - ty + b.height / 2 - (a.top + a.height / 2);
        const s = b.width / a.width;
        const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
        root.classList.add("tray-handoff");
        root.classList.remove("tray-loading");
        icon.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }], {
          duration: HANDOFF_MS,
          easing: ease,
          fill: "forwards",
        });
        bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 100, easing: ease, fill: "forwards" });
        setTimeout(() => root.classList.remove("tray-handoff"), HANDOFF_MS);
      } else {
        root.classList.remove("tray-loading");
      }
    };
    const onSkip = () => finish(true);
    window.addEventListener("pointerdown", onSkip);
    window.addEventListener("keydown", onSkip);

    const shownFor = performance.now() - (window.__trayShownAt ?? 0);
    const wait = Math.max(MIN_SHOWN_MS - shownFor, 0);
    // Fonts move the headline; wait for them, but never longer than a second.
    const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1000))]);
    Promise.all([fonts, new Promise((r) => setTimeout(r, wait))]).then(() => finish(false));
    return () => {
      window.removeEventListener("pointerdown", onSkip);
      window.removeEventListener("keydown", onSkip);
    };
  }, []);

  return (
    <div className="tray-loader" aria-hidden="true">
      <div className="tray-loader-bg surface-aluminum" />
      <div className="tray-loader-icon">
        <span className="tray-loader-paper" />
        <TrayMark className="tray-loader-mark" />
      </div>
    </div>
  );
}
