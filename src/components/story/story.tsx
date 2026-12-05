"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion";
import { HOUSE_SPRING } from "@/components/hero/mac-screen";
import { BODIES, CAPTIONS, LABELS, LIFT, POSES, TILES, type Pose, type TileId } from "@/components/story/story-data";
import { StoryStage, type StageFrame } from "@/components/story/story-stage";

const PINNED_QUERY = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

// Scroll progress (0 to 1) where each step begins.
const STEP_AT = [0, 0.42, 0.7];
const TILTS = [-2, 1.5, -1];

export function Story() {
  return (
    <section aria-labelledby="story-title" className="relative overflow-x-clip">
      <h2 id="story-title" className="sr-only">
        How Tray works
      </h2>
      <ol className="sr-only">
        {CAPTIONS.map((caption, i) => (
          <li key={caption}>
            {caption} {BODIES[i]}
          </li>
        ))}
      </ol>

      <div className="hidden lg:motion-safe:block">
        <PinnedStory />
      </div>
      <div className="lg:motion-safe:hidden">
        <StaticStory />
      </div>
    </section>
  );
}

function PinnedStory() {
  const scope = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const stepRef = useRef(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(PINNED_QUERY, () => {
        const q = gsap.utils.selector(scope);
        const el = (part: string, id: TileId) => q(`.js-${part}-${id}`);

        // Moves one tile to a pose: the track carries the offset, the tile its scale,
        // and the screenshot and its outline cross-fade when it is replaced or comes back.
        const to = (tl: gsap.core.Timeline | null, id: TileId, p: Pose, at = 0, dur = 0.07) => {
          const parts: [gsap.TweenTarget, gsap.TweenVars][] = [
            [el("track", id), { xPercent: p.x, yPercent: p.y, opacity: p.opacity }],
            [el("tile", id), { scale: p.scale }],
            [el("face", id), { opacity: p.replaced ? 0 : 1 }],
            [el("outline", id), { opacity: p.replaced ? 1 : 0 }],
          ];
          for (const [target, vars] of parts) {
            if (tl) tl.to(target, { ...vars, duration: dur }, at);
            else gsap.set(target, vars);
          }
        };

        for (const { id } of TILES) to(null, id, POSES.enter);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: scope.current,
            start: "top top",
            end: "+=280%",
            pin: true,
            scrub: 0.6,
            onUpdate: (self) => {
              let s = 0;
              for (let i = 0; i < STEP_AT.length; i++) if (self.progress >= STEP_AT[i]) s = i;
              if (s !== stepRef.current) {
                stepRef.current = s;
                setStep(s);
              }
            },
          },
        });

        // 1. Your clipboard only remembers one: each new screenshot replaces the last,
        //    which drops back to a faint outline.
        to(tl, "a", POSES.slot, 0.03);
        to(tl, "a", POSES.replaced.a, 0.14);
        to(tl, "b", POSES.slot, 0.14);
        to(tl, "b", POSES.replaced.b, 0.26);
        to(tl, "a", POSES.pushed, 0.26);
        to(tl, "c", POSES.slot, 0.26);
        tl.to(q(".js-replaced"), { opacity: 1, duration: 0.04 }, 0.32);

        // 2. Tray keeps them all: the outlines fill back in and settle into a stack.
        tl.to(q(".js-replaced"), { opacity: 0, duration: 0.03 }, 0.41);
        for (const { id } of TILES) to(tl, id, POSES.stack[id], 0.42, 0.1);
        tl.to(q(".js-ages"), { opacity: 1, duration: 0.04 }, 0.52);

        // 3. Use any of them: the stack fans into a row and the code screenshot lifts out.
        tl.to(q(".js-ages"), { opacity: 0, duration: 0.03 }, 0.69);
        for (const { id } of TILES) to(tl, id, POSES.fan[id], 0.7, 0.09);
        tl.to(el("track", "a"), { yPercent: POSES.fan.a.y + LIFT.y, duration: 0.06 }, 0.85);
        tl.to(el("tile", "a"), { scale: LIFT.scale, duration: 0.06 }, 0.85);
        tl.to(q(".js-ring, .js-pointer"), { opacity: 1, duration: 0.04 }, 0.87);

        tl.set({}, {}, 1);

        // Pin positions depend on the web font's metrics.
        document.fonts?.ready.then(() => ScrollTrigger.refresh());
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <div ref={scope} className="flex h-dvh items-center">
      <div className="mx-auto grid w-full max-w-[80rem] grid-cols-[minmax(0,22rem)_minmax(0,1fr)] items-center gap-10 px-8 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <CaptionNote step={step} />
        <div className="mx-auto w-full max-w-[calc(80dvh*760/500)]" aria-hidden="true">
          <StoryStage label={LABELS[step]} />
        </div>
      </div>
    </div>
  );
}

/*
  The one sticky note in the section. When the step changes, the old note
  peels up and away and the new one is already underneath.
*/
function CaptionNote({ step }: { step: number }) {
  const reduced = useReducedMotionSafe();
  return (
    <div className="grid [perspective:800px]" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={step}
          className="col-start-1 row-start-1"
          style={{ transformOrigin: "50% 0%" }}
          initial={{ opacity: reduced ? 0 : 1, zIndex: 0 }}
          animate={{ opacity: 1, zIndex: 0 }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0.2 } }
              : { opacity: 0, y: -60, rotate: TILTS[step] - 8, rotateX: 45, zIndex: 1, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }
          }
          transition={reduced ? { duration: 0.2 } : HOUSE_SPRING}
        >
          <Note step={step} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// A large square sticky note: the caption, then a line on what is happening.
function Note({ step }: { step: number }) {
  return (
    <div
      className="flex aspect-square flex-col justify-between bg-highlighter p-[clamp(1.5rem,1rem+1.2vw,2.25rem)] text-ink shadow-[0_1px_1px_rgb(36_38_42/0.12),0_22px_34px_-16px_rgb(36_38_42/0.5)]"
      style={{ rotate: `${TILTS[step]}deg` }}
    >
      <p className="font-wide text-[clamp(1.75rem,1.1rem+1.4vw,2.5rem)] leading-[1.05] text-pretty">{CAPTIONS[step]}</p>
      <p className="text-[clamp(1rem,0.9rem+0.25vw,1.15rem)] leading-snug text-pretty">{BODIES[step]}</p>
    </div>
  );
}

// Mobile, tablet and reduced motion: each caption with the end state of its step.
function StaticStory() {
  return (
    <div className="mx-auto grid max-w-[60rem] gap-20 px-5 py-20 sm:px-8">
      {CAPTIONS.map((caption, i) => (
        <div key={caption} className="grid items-center justify-items-center gap-8 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]" aria-hidden="true">
          <div className="w-full max-w-[20rem]">
            <Note step={i} />
          </div>
          <div className="w-full max-w-[34rem]">
            <StoryStage frame={i as StageFrame} label={LABELS[i]} />
          </div>
        </div>
      ))}
    </div>
  );
}
