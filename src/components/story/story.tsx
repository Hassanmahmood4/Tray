"use client";

import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { ARRIVALS, CAPTIONS, HOW_STEPS, POSES, STAGE, type Pose } from "@/components/story/story-data";
import { P } from "@/components/panel/panel-theme";
import { StoryStage } from "@/components/story/story-stage";
import { NoteFace, StickyNotes, TILTS } from "@/components/story/sticky-note";
import { TryPanel } from "@/components/try/try-panel";
import { useTrayDemo, type TrayDemo } from "@/components/try/use-tray-demo";

// The desktop slice is drawn at app size (the panel is 340pt) and enlarged on desktop so it leads the section.
const STAGE_SCALE = 1.2;
// Fits the 375px-wide layout.
const MOBILE_SCALE = 0.88;

const PINNED_QUERY = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

// Scroll progress (0 to 1) where each caption begins.
const STEP_AT = [0, 0.26, 0.54, 0.86];
// Header count: how many screenshots have landed in the tray so far.
const countAt = (p: number) => ARRIVALS.filter((t) => p >= t + 0.02).length;

export function Story() {
  return (
    <section aria-labelledby="story-title" className="relative">
      <h2 id="story-title" className="sr-only">
        How Tray works
      </h2>
      {/* Screen readers get the whole story as a list; the visuals are decorative. */}
      <ol className="sr-only">
        {CAPTIONS.map((c, i) => (
          <li key={c}>
            {c}
            {i === 2 && ` ${HOW_STEPS.map((s) => `${s.title}: ${s.body}`).join(" ")}`}
          </li>
        ))}
      </ol>

      <div className="hidden md:motion-safe:block">
        <PinnedStory />
      </div>
      <div className="md:motion-safe:hidden">
        <StaticStory />
      </div>
    </section>
  );
}

function PinnedStory() {
  const scope = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [count, setCount] = useState(0);
  const stepRef = useRef(0);
  const demo = useTrayDemo();
  const trying = step === 3;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(PINNED_QUERY, () => {
        const q = gsap.utils.selector(scope);
        const card = (id: string) => q(`.js-card-${id}`);
        const inner = (id: string) => q(`.js-inner-${id}`);
        const vars = (p: Pose) => ({ x: p.x, y: p.y, scaleX: p.scaleX, scaleY: p.scaleY, rotate: p.rotate, opacity: p.opacity });

        // Start state
        for (const id of ["a", "b", "c"]) {
          gsap.set(card(id), vars(POSES.above));
          gsap.set(inner(id), POSES.above.inner);
        }
        gsap.set(q(".js-how"), { opacity: 0 });
        gsap.set(q(".js-how-item"), { opacity: 0.3 });
        // The panel starts open and empty. Rows sit at their final places inside .js-list;
        // after the m-th arrival (0-based) the list is shifted up by (7 - m) rows, so the
        // newest is always in the top row.
        const ROW = P.rowH + P.rowGap;
        const last = ARRIVALS.length - 1;
        gsap.set(q(".js-list"), { y: -last * ROW });
        gsap.set(q("[class*='js-arrive-']"), { opacity: 0 });

        const move = (tl: gsap.core.Timeline, id: string, pose: Pose, at: number, dur = 0.06) => {
          tl.to(card(id), { ...vars(pose), duration: dur }, at);
          tl.to(inner(id), { ...pose.inner, duration: dur }, at);
        };

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: scope.current,
            start: "top top",
            end: "+=320%",
            pin: true,
            scrub: 0.6,
            onUpdate: (self) => {
              const p = self.progress;
              let s = 0;
              for (let i = 0; i < STEP_AT.length; i++) if (p >= STEP_AT[i]) s = i;
              if (s !== stepRef.current) {
                setDir(s > stepRef.current ? 1 : -1);
                stepRef.current = s;
                setStep(s);
              }
              setCount(countAt(p));
            },
          },
        });

        // 1-2. Each screenshot drops into the top row and the list slides down to make room.
        //      The older five land first in quick succession, then A, B and C arrive as cards.
        const cardAt: Record<number, string> = { [last - 2]: "a", [last - 1]: "b", [last]: "c" };
        const rowPose = [POSES.row0, POSES.row1, POSES.row2];
        ARRIVALS.forEach((t, m) => {
          if (m === 0) tl.to(q(".js-empty"), { opacity: 0, duration: 0.02 }, t);
          tl.to(q(".js-list"), { y: (m - last) * ROW, duration: 0.03 }, t);
          tl.to(q(`.js-arrive-${m}`), { opacity: 1, duration: 0.03 }, t + (cardAt[m] ? 0.04 : 0.01));
          // Cards already in the list move down a row with it.
          Object.entries(cardAt).forEach(([k, id]) => {
            const row = m - Number(k);
            if (row >= 0) move(tl, id, rowPose[row], t, row === 0 ? 0.06 : 0.03);
          });
        });

        // 3. Capture, collect, use: the three steps light up in turn.
        tl.to(q(".js-how"), { opacity: 1, duration: 0.03 }, 0.55);
        q(".js-how-item").forEach((el, i) => {
          tl.to(el, { opacity: 1, duration: 0.04 }, 0.58 + i * 0.08);
        });

        // Hold the last frame so "Go ahead, try it." has room before the pin releases.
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
      <div className="mx-auto grid w-full max-w-[76rem] grid-cols-[minmax(0,26rem)_auto] items-center justify-between gap-12 px-8">
        <div>
          <div className="max-w-[22rem]">
            <StickyNotes step={step} dir={dir} />
          </div>
          <HowList className="js-how mt-10" itemClassName="js-how-item" />
          <div className={`mt-8 transition-opacity duration-300 ${trying ? "opacity-100" : "pointer-events-none opacity-0"}`} inert={!trying}>
            <TakeShotButton demo={demo} />
          </div>
        </div>
        <div className="relative pr-[4%]" style={{ width: STAGE.w * STAGE_SCALE, height: STAGE.h * STAGE_SCALE, boxSizing: "content-box" }}>
          {/* GSAP animates inside the stage; React only swaps it for the live panel at the last step. */}
          <div className="origin-top-left" style={{ scale: STAGE_SCALE, opacity: trying ? 0 : 1 }} aria-hidden="true">
            <StoryStage count={count} />
          </div>
          <div
            className={`absolute top-0 left-0 origin-top-left transition-opacity duration-150 ${trying ? "opacity-100" : "pointer-events-none opacity-0"}`}
            style={{ scale: STAGE_SCALE }}
            inert={!trying}
          >
            <TryPanel demo={demo} scale={STAGE_SCALE} active={trying} />
          </div>
        </div>
      </div>
    </div>
  );
}

function HowList({ className, itemClassName }: { className?: string; itemClassName?: string }) {
  return (
    <ol className={`grid max-w-[26rem] gap-4 ${className ?? ""}`}>
      {HOW_STEPS.map((s) => (
        <li key={s.title} className={`grid grid-cols-[6.5rem_1fr] gap-3 ${itemClassName ?? ""}`}>
          <span className="font-wide text-lg leading-snug text-ink">{s.title}</span>
          <span className="leading-snug text-space-gray">{s.body}</span>
        </li>
      ))}
    </ol>
  );
}

function TakeShotButton({ demo }: { demo: TrayDemo }) {
  return (
    <div>
      <button
        type="button"
        onClick={demo.add}
        data-tray-keep-open
        className="inline-flex h-11 items-center gap-2 rounded-full border border-space-gray/40 bg-paper/50 px-5 font-medium text-ink transition-colors hover:border-space-gray/70 hover:bg-paper/80"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4" aria-hidden="true">
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M12 9v6M9 12h6" />
        </svg>
        Take a screenshot
      </button>
      <p className="mt-3 max-w-[30ch] text-sm text-space-gray">
        Then hover a row, copy it, drag it out of the panel, or swipe it away.
      </p>
    </div>
  );
}

// Mobile and reduced motion: each caption with the end state of its step.
function StaticStory() {
  const demo = useTrayDemo();
  return (
    <div className="mx-auto grid max-w-[76rem] gap-20 px-5 py-20 sm:px-8">
      {CAPTIONS.map((caption, i) => (
        <div key={caption} className="grid items-center justify-items-center gap-10 md:grid-cols-2">
          <div className="w-full max-w-[18rem] md:max-w-[22rem]">
            <div aria-hidden="true">
              <NoteFace tilt={TILTS[i]}>{caption}</NoteFace>
            </div>
            {i === 2 && <HowList className="mt-8" />}
            {i === 3 && (
              <div className="mt-8">
                <TakeShotButton demo={demo} />
              </div>
            )}
          </div>
          {i < 2 && (
            <div style={{ width: STAGE.w * MOBILE_SCALE, height: STAGE.h * MOBILE_SCALE }} aria-hidden="true">
              <div className="origin-top-left" style={{ scale: MOBILE_SCALE }}>
                <StoryStage frame={i === 0 ? 0 : 1} count={i === 0 ? 0 : ARRIVALS.length} />
              </div>
            </div>
          )}
          {i === 3 && (
            <div style={{ width: STAGE.w * MOBILE_SCALE, height: STAGE.h * MOBILE_SCALE }}>
              <div className="origin-top-left" style={{ scale: MOBILE_SCALE }}>
                <TryPanel demo={demo} scale={MOBILE_SCALE} />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
