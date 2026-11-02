import type { ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion";
import { CAPTIONS } from "@/components/story/story-data";

export const TILTS = [-2.5, 1.5, -1, 2];

export function NoteFace({ children, tilt = 0 }: { children: ReactNode; tilt?: number }) {
  return (
    <div
      className="relative flex aspect-square w-full items-end bg-highlighter p-7 shadow-[0_1px_1px_rgb(36_38_42/0.12),0_18px_30px_-14px_rgb(36_38_42/0.45)]"
      style={{ rotate: `${tilt}deg` }}
    >
      {/* Slightly lifted bottom-right corner */}
      <div
        className="pointer-events-none absolute right-0 bottom-0 size-10"
        style={{ background: "linear-gradient(135deg, transparent 50%, rgb(36 38 42 / 0.10) 50%, rgb(255 255 255 / 0.35) 100%)" }}
      />
      <p className="font-wide text-[clamp(1.6rem,1.1rem+1.3vw,2.125rem)] leading-[1.08] text-pretty text-ink">{children}</p>
    </div>
  );
}

/*
  Notes swap like a real pad. Scrolling forward, the current note peels up and
  away to reveal the next one already underneath. Scrolling back, the previous
  note is pressed back on top.
*/
const variants: Variants = {
  enter: (dir: number) =>
    dir > 0 ? { opacity: 1, scale: 0.985, zIndex: 1 } : { opacity: 0, y: -36, rotate: -5, scale: 1.04, zIndex: 2 },
  rest: (dir: number) => ({
    opacity: 1,
    y: 0,
    x: 0,
    rotate: 0,
    rotateX: 0,
    scale: 1,
    zIndex: dir > 0 ? 1 : 2,
    transition: { type: "spring", stiffness: 300, damping: 30 },
  }),
  exit: (dir: number) =>
    dir > 0
      ? {
          opacity: 0,
          y: -140,
          x: -30,
          rotate: -10,
          rotateX: 55,
          zIndex: 2,
          transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1], opacity: { duration: 0.3, delay: 0.1 } },
        }
      : { opacity: 0, zIndex: 1, transition: { duration: 0.2 } },
};

const fade: Variants = {
  enter: { opacity: 0 },
  rest: { opacity: 1, transition: { duration: 0.25 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

export function StickyNotes({ step, dir }: { step: number; dir: number }) {
  const reduced = useReducedMotionSafe();
  return (
    <div className="relative w-full [perspective:900px]" aria-hidden="true">
      {/* Invisible spacer keeps the box square */}
      <div className="invisible">
        <NoteFace>{" "}</NoteFace>
      </div>
      <AnimatePresence initial={false} custom={dir}>
        <motion.div
          key={step}
          className="absolute inset-0"
          style={{ transformOrigin: "50% 0%" }}
          custom={dir}
          variants={reduced ? fade : variants}
          initial="enter"
          animate="rest"
          exit="exit"
        >
          <NoteFace tilt={TILTS[step]}>{CAPTIONS[step]}</NoteFace>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
