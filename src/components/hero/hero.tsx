import type { CSSProperties } from "react";
import { HeroScene } from "@/components/hero/hero-scene";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="overflow-x-clip">
      <div className="mx-auto max-w-[76rem] px-5 pt-[clamp(2.5rem,6vw,5.5rem)] sm:px-8">
        <h1 id="hero-title" className="font-wide max-w-[17ch] text-display text-ink">
          {/* Each line rises out of its own mask, a beat apart */}
          <span className="enter-mask">
            <span className="enter-line block" style={{ "--enter-delay": "0.15s" } as CSSProperties}>
              Your screenshots,
            </span>
          </span>{" "}
          <span className="enter-mask">
            <span className="enter-line block" style={{ "--enter-delay": "0.27s" } as CSSProperties}>
              stacked and waiting.
            </span>
          </span>
        </h1>
        <p className="enter mt-7 max-w-[40ch] text-lead text-space-gray" style={{ "--enter-delay": "0.55s" } as CSSProperties}>
          Each new screenshot on your clipboard replaces the last one. Tray keeps them all in
          your menu bar, ready to copy, drag or delete.
        </p>
      </div>

      {/*
        The desk scene. On narrow screens the laptop is wider than the viewport and
        shifted left, so the menu bar corner and the Tray panel stay readable.
      */}
      <div className="mx-auto max-w-[76rem] px-5 pt-[clamp(3rem,7vw,5.5rem)] pb-[clamp(5rem,10vw,9rem)] sm:px-8">
        <div
          className="enter relative ml-[-95%] w-[195%] sm:ml-[-30%] sm:w-[130%] lg:ml-0 lg:w-full"
          style={{ "--enter-delay": "0.75s", animationDuration: "1.2s" } as CSSProperties}
        >
          <HeroScene />
        </div>
      </div>
    </section>
  );
}
