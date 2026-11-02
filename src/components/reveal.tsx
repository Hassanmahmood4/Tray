"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/*
  Reveals its [data-reveal] descendants once, the first time the block scrolls
  into view: a short pause, then each one fades up 18px, 90ms apart.
  Scroll-driven, so GSAP owns it. Reduced motion: shown as is.
*/
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-reveal]", {
          opacity: 0,
          y: 18,
          duration: 0.9,
          delay: 0.12,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: { trigger: scope.current, start: "top 82%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
