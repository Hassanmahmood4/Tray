"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { FEATURES } from "@/components/scatter/scatter-data";
import { FeatureCardInner, FeatureFace } from "@/components/scatter/feature-card";
import { TrayBack, TrayFront } from "@/components/hero/desk-tray";
import { DownloadButton } from "@/components/download-button";
import { Reveal } from "@/components/reveal";

// Small tilts while the cards sit in a neat stack.
const STACK_TILT = [-2, 1.5, -1, 2.5, -1.5, 1, -2.5, 0.5];

const TRAY_BOX =
  "pointer-events-none absolute bottom-[5vh] left-1/2 aspect-[420/150] w-[min(24rem,30vw)] -translate-x-1/2 opacity-0";

// Scroll progress window in which the scattered cards can be hovered and dragged.
const SCATTERED = [0.38, 0.68];

export function Scatter() {
  return (
    <section aria-labelledby="features-title" className="overflow-x-clip">
      <h2 id="features-title" className="sr-only">
        What Tray does
      </h2>
      <div className="hidden md:block">
        <DesktopScatter />
      </div>
      <div className="md:hidden">
        <MobileStack />
      </div>
      <Closing />
    </section>
  );
}

function DesktopScatter() {
  const scope = useRef<HTMLDivElement>(null);
  const [interactive, setInteractive] = useState(false);
  const [front, setFront] = useState<number | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        { motion: "(min-width: 768px) and (prefers-reduced-motion: no-preference)", still: "(min-width: 768px) and (prefers-reduced-motion: reduce)" },
        (ctx) => {
          if (ctx.conditions?.still) {
            // Reduced motion: the cards are already scattered, nothing moves on scroll.
            setInteractive(true);
            return () => setInteractive(false);
          }

          const stage = scope.current!;
          const cards = gsap.utils.toArray<HTMLElement>(".js-feature", stage);
          const trays = gsap.utils.toArray<SVGElement>(".js-tray", stage);
          const tray = trays[0] as unknown as HTMLElement;

          // Offsets from each card's scattered spot to the stage center, and into the tray.
          const toCenterX = (i: number) => stage.clientWidth * (0.5 - FEATURES[i].x / 100);
          const toCenterY = (i: number) => stage.clientHeight * (0.5 - FEATURES[i].y / 100);
          // Inside the tray: each card is scaled to fit the floor (they differ in size) and
          // centered just above the front wall, which hides their lower edges.
          const trayBox = () => {
            const t = tray.getBoundingClientRect();
            const s = stage.getBoundingClientRect();
            return { t, cx: t.left - s.left + t.width / 2 - s.width / 2, cy: t.top - s.top - s.height / 2 };
          };
          const toTrayScale = (i: number) => {
            const { t } = trayBox();
            return Math.min((t.height * 0.56) / cards[i].offsetHeight, (t.width * 0.5) / cards[i].offsetWidth);
          };
          const toTrayX = (i: number) => {
            const { t, cx } = trayBox();
            return toCenterX(i) + cx + (i - (cards.length - 1) / 2) * t.width * 0.025;
          };
          const toTrayY = (i: number) => {
            const { t, cy } = trayBox();
            return toCenterY(i) + cy + t.height * (0.5 + (i % 3) * 0.02);
          };

          gsap.set(cards, {
            xPercent: -50,
            yPercent: -50,
            x: (i) => toCenterX(i),
            y: (i) => toCenterY(i),
            rotation: (i) => STACK_TILT[i],
          });
          gsap.set(trays, { opacity: 0 });

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: stage,
              start: "top top",
              end: "+=300%",
              pin: true,
              scrub: 0.6,
              invalidateOnRefresh: true,
              onUpdate: (self) => setInteractive(self.progress >= SCATTERED[0] && self.progress <= SCATTERED[1]),
            },
          });

          // Burst outward from the stack
          tl.to(cards, { x: 0, y: 0, rotation: (i) => FEATURES[i].r, duration: 0.26, stagger: 0.012 }, 0.08);
          // Sweep back into a stack, last card first
          tl.to(
            cards,
            { x: (i) => toCenterX(i), y: (i) => toCenterY(i), rotation: (i) => STACK_TILT[i], duration: 0.13, stagger: { each: 0.008, from: "end" } },
            SCATTERED[1],
          );
          tl.to(trays, { opacity: 1, duration: 0.06 }, 0.72);
          // Slide down into the tray and rest there, lower edges behind its front wall
          tl.to(
            cards,
            { x: (i) => toTrayX(i), y: (i) => toTrayY(i), scale: (i) => toTrayScale(i), rotation: (i) => STACK_TILT[i] * 0.5, duration: 0.08, stagger: 0.004 },
            // Settled by about 0.95, then held in the tray until the pin releases.
            0.84,
          );
          tl.set({}, {}, 1);

          return () => setInteractive(false);
        },
      );
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <div ref={scope} className="relative h-dvh min-h-[40rem]">
      {/* The tray the cards sweep into: back below the cards, front wall above them */}
      <TrayBack className={`js-tray ${TRAY_BOX} z-0`} />
      <TrayFront className={`js-tray ${TRAY_BOX} z-[200]`} />

      {FEATURES.map((f, i) => (
        <div
          key={f.title}
          className="js-feature absolute"
          style={{
            left: `${f.x}%`,
            top: `${f.y}%`,
            width: `min(${f.w}px, ${(f.w / 14.4).toFixed(2)}vw)`,
            transform: `translate(-50%, -50%) rotate(${f.r}deg)`,
            zIndex: front === i ? 60 : 10 + i,
          }}
        >
          <FeatureCardInner feature={f} index={i} interactive={interactive} onFront={() => setFront(i)} />
        </div>
      ))}
    </div>
  );
}

// Mobile: a vertical, slightly overlapping stack that fans out as it scrolls in.
function MobileStack() {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".js-fan", scope.current).forEach((el, i) => {
          gsap.fromTo(
            el,
            { rotation: 0, x: 0, y: 48 },
            {
              rotation: FEATURES[i].r * 0.6,
              x: i % 2 ? 10 : -10,
              y: 0,
              ease: "none",
              scrollTrigger: { trigger: el, start: "top 95%", end: "top 55%", scrub: 0.5 },
            },
          );
        });
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <div ref={scope} className="mx-auto flex max-w-md flex-col px-6 pt-16 pb-8">
      {FEATURES.map((f, i) => (
        <div
          key={f.title}
          className={`js-fan w-[78%] ${i > 0 ? "-mt-6" : ""} ${i % 2 ? "self-end" : "self-start"}`}
          style={{ transform: `translateX(${i % 2 ? 10 : -10}px) rotate(${f.r * 0.6}deg)`, zIndex: FEATURES.length - i }}
        >
          <FeatureFace feature={f} index={i} />
          <div className="h-10" />
        </div>
      ))}
    </div>
  );
}

function Closing() {
  return (
    <Reveal className="mx-auto max-w-[76rem] px-5 pt-[clamp(4rem,10vw,8rem)] pb-[clamp(2rem,5vw,4rem)] sm:px-8">
      <h2 data-reveal className="font-wide max-w-[16ch] text-title text-ink">
        Keep every screenshot you take.
      </h2>
      <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <ul className="grid gap-1.5 text-lead text-space-gray">
          <li data-reveal>macOS 14 or later</li>
          <li data-reveal>Free</li>
          <li data-reveal>Everything stays on your Mac</li>
        </ul>
        <div data-reveal>
          <DownloadButton />
        </div>
      </div>
    </Reveal>
  );
}
