import type { CSSProperties, Ref } from "react";
import { AnimatePresence, motion, type Transition } from "framer-motion";
import { TrayMark } from "@/components/tray-mark";
import { SHOTS } from "@/components/hero/fake-shots";
import { material, P, T } from "@/components/panel/panel-theme";

/*
  The laptop screen is laid out in macOS points on a 1200 x 750 display (a scaled Retina mode).
  --pt is set on the screen root from its container width, so everything
  inside scales with the laptop and stays crisp at any size.
*/
export const pt = (n: number) => `calc(var(--pt) * ${n})`;

const SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';

export const HOUSE_SPRING: Transition = { type: "spring", stiffness: 300, damping: 30 };

export type PanelItem = { key: number; kind: number };

export type ScreenState = {
  items: PanelItem[];
  count: number;
  open: boolean;
  /** Kind shown in the desktop window, the next thing to be captured. */
  upcoming: number;
  marquee: boolean;
  /** Increments on every capture; drives the flash and the icon drop. */
  captures: number;
  reduced: boolean;
};

const WINDOW_ORIGIN = { left: 110, top: 120 };

export function MacScreen({ state, largeSlotRef }: { state: ScreenState; largeSlotRef: Ref<HTMLDivElement> }) {
  return (
    <div className="@container absolute inset-0 overflow-hidden">
      <div
        className="relative h-full w-full"
        style={{ "--pt": "calc(100cqw / 1200)", fontFamily: SYSTEM_FONT } as CSSProperties}
      >
        <Wallpaper />
        <DesktopWindow kind={state.upcoming} marquee={state.marquee} reduced={state.reduced} />
        <MenuBar open={state.open} captures={state.captures} reduced={state.reduced} />
        <AnimatePresence>
          {state.open && <TrayPanel state={state} largeSlotRef={largeSlotRef} />}
        </AnimatePresence>
        {/* Shutter flash */}
        {state.captures > 0 && !state.reduced && (
          <motion.div
            key={state.captures}
            className="pointer-events-none absolute inset-0 bg-paper"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.28, 0] }}
            transition={{ duration: 0.3, times: [0, 0.2, 1] }}
          />
        )}
      </div>
    </div>
  );
}

// Static stand-in for the background video loop; also its poster.
export function Wallpaper() {
  return (
    <div
      className="absolute inset-0"
      style={{
        background: [
          "radial-gradient(70% 90% at 22% 30%, rgb(128 144 236 / 0.55), transparent 70%)",
          "radial-gradient(60% 70% at 85% 85%, rgb(59 61 64 / 0.85), transparent 70%)",
          "radial-gradient(50% 60% at 70% 15%, rgb(215 217 220 / 0.35), transparent 70%)",
          "linear-gradient(160deg, #3a4fcc 0%, #2a3fbf 38%, #26306f 72%, #24262a 100%)",
        ].join(","),
      }}
    />
  );
}

// The app window the visitor "screenshots". It shows whatever lands in Tray next.
function DesktopWindow({ kind, marquee, reduced }: { kind: number; marquee: boolean; reduced: boolean }) {
  const { Shot, aspect } = SHOTS[kind];
  const w = aspect >= 1.6 ? 520 : aspect > 1 ? 440 : 340;
  const h = w / aspect;
  return (
    <>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={kind}
          className="absolute overflow-hidden"
          style={{
            left: pt(WINDOW_ORIGIN.left),
            top: pt(WINDOW_ORIGIN.top),
            width: pt(w),
            height: pt(h),
            borderRadius: pt(10),
            boxShadow: `0 0 0 ${pt(0.5)} rgb(20 22 30 / 0.5), 0 ${pt(14)} ${pt(40)} rgb(16 18 40 / 0.45)`,
          }}
          initial={{ opacity: 0, scale: reduced ? 1 : 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <Shot />
        </motion.div>
      </AnimatePresence>

      {/* Selection marquee, drawn from the top-left corner like Cmd+Ctrl+Shift+4 */}
      <AnimatePresence>
        {marquee && (
          <motion.div
            className="pointer-events-none absolute"
            style={{
              left: pt(WINDOW_ORIGIN.left - 6),
              top: pt(WINDOW_ORIGIN.top - 6),
              width: pt(w + 12),
              height: pt(h + 12),
              transformOrigin: "0 0",
              background: "rgb(215 217 220 / 0.18)",
              boxShadow: `inset 0 0 0 ${pt(1)} rgb(255 255 255 / 0.85)`,
            }}
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 0.6, ease: [0.45, 0, 0.2, 1] }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function MenuBar({ open, captures, reduced }: { open: boolean; captures: number; reduced: boolean }) {
  return (
    <div
      className="absolute inset-x-0 top-0 flex items-center justify-between text-white"
      style={{
        height: pt(28),
        paddingInline: pt(14),
        fontSize: pt(13),
        background: "rgb(36 38 42 / 0.28)",
        backdropFilter: "blur(20px)",
      }}
    >
      <div className="flex items-center" style={{ gap: pt(22) }}>
        <AppleGlyph size={15} />
        <span className="font-semibold">Finder</span>
        <span>File</span>
        <span>Edit</span>
        <span>View</span>
        <span>Window</span>
      </div>
      <div className="flex items-center font-medium" style={{ gap: pt(18) }}>
        <span
          className="flex items-center justify-center transition-colors duration-150"
          style={{
            width: pt(28),
            height: pt(22),
            borderRadius: pt(5),
            background: open ? "rgb(255 255 255 / 0.26)" : "transparent",
          }}
        >
          {/* Drop-and-settle each time a screenshot is caught */}
          <motion.span
            key={captures}
            className="flex"
            initial={false}
            animate={captures > 0 && !reduced ? { y: ["0%", "16%", "0%"] } : undefined}
            transition={{ duration: 0.3, times: [0, 0.35, 1], ease: "easeOut" }}
          >
            <TrayMark className="h-[1.3em] w-auto" />
          </motion.span>
        </span>
        <MenuIcon d="M10.5 18a7.5 7.5 0 1 1 5.3-2.2L21 21" />
        <MenuIcon d="M2.5 9.5a14 14 0 0 1 19 0M6 13a9 9 0 0 1 12 0M9.5 16.5a4 4 0 0 1 5 0M12 20h.01" />
        <Battery />
        <MenuIcon d="M7 4h10a3 3 0 0 1 0 6H7a3 3 0 0 1 0-6zM7 14h10a3 3 0 0 1 0 6H7a3 3 0 0 1 0-6zM7 7h.01M17 17h.01" />
        <span className="tabular-nums">Fri Oct 30&nbsp;&nbsp;9:41 AM</span>
      </div>
    </div>
  );
}

const rise = {
  hidden: { opacity: 0, y: 5 },
  shown: (i: number) => ({ opacity: 1, y: 0, transition: { ...HOUSE_SPRING, delay: 0.06 + i * 0.02 } }),
};

// The loop has no clock; rows read their age from their place in the list.
const AGES = ["Just now", "2 minutes ago", "5 minutes ago", "12 minutes ago", "25 minutes ago"];

function TrayPanel({ state, largeSlotRef }: { state: ScreenState; largeSlotRef: Ref<HTMLDivElement> }) {
  const rows = state.items.slice(0, P.maxRows);
  const reduced = state.reduced;
  const enter = (i: number) => ({ custom: i, variants: rise, initial: reduced ? false : "hidden", animate: "shown" }) as const;

  // The list design (ListOption.dc.html) in points, on the menu material.
  return (
    <motion.div
      className="absolute flex flex-col"
      style={{
        top: pt(34),
        right: pt(118),
        width: pt(P.w),
        padding: pt(P.pad),
        borderRadius: pt(P.radius),
        transformOrigin: "30% 0",
        ...material(pt),
        color: T.text,
      }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.header
        {...enter(0)}
        className="flex items-center justify-between"
        style={{ height: pt(P.headerH), padding: `0 ${pt(4)} ${pt(8)}` }}
      >
        <div className="flex items-baseline" style={{ gap: pt(8) }}>
          <span className="font-semibold" style={{ fontSize: pt(14) }}>Tray</span>
          <span className="tabular-nums" style={{ fontSize: pt(12), color: T.sub }}>{state.count} screenshots</span>
        </div>
        <span className="font-medium" style={{ fontSize: pt(12), padding: `${pt(4)} ${pt(10)}`, borderRadius: pt(6), background: T.btnBg }}>
          Clear
        </span>
      </motion.header>

      {/* Each capture slides in at the top; the others move down a row */}
      <motion.div {...enter(1)} className="flex flex-col" style={{ gap: pt(P.rowGap), paddingTop: pt(P.rowGap) }}>
        <AnimatePresence initial={false} mode="popLayout">
          {rows.map((item, i) => (
            <motion.div
              key={item.key}
              layout
              className="flex items-center"
              style={{ height: pt(P.rowH), padding: pt(P.thumbInset), gap: pt(12), borderRadius: pt(P.rowRadius) }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={reduced ? { duration: 0 } : HOUSE_SPRING}
            >
              <div
                ref={i === 0 ? largeSlotRef : undefined}
                className="shrink-0 overflow-hidden"
                style={{ width: pt(P.thumbW), height: pt(P.thumbH), borderRadius: pt(P.thumbRadius), boxShadow: `0 0 0 ${pt(0.5)} ${T.border}` }}
              >
                <ShotView kind={item.kind} crop />
              </div>
              <div className="flex flex-col" style={{ gap: pt(2) }}>
                <span className="font-medium" style={{ fontSize: pt(13) }}>{AGES[i]}</span>
                <span className="tabular-nums" style={{ fontSize: pt(11), color: T.sub }}>{SHOTS[item.kind].size}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

export function ShotView({ kind, crop }: { kind: number; crop?: boolean }) {
  const { Shot } = SHOTS[kind];
  return <Shot crop={crop} />;
}

function MenuIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: pt(17), height: pt(17) }} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Battery() {
  return (
    <svg viewBox="0 0 28 14" fill="none" style={{ width: pt(26), height: pt(13) }} aria-hidden="true">
      <rect x="0.75" y="0.75" width="23.5" height="12.5" rx="3.5" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" />
      <rect x="3" y="3" width="15" height="8" rx="1.5" fill="currentColor" />
      <path d="M26 5v4" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function AppleGlyph({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 17 20" fill="currentColor" style={{ width: pt(size), height: pt(size * 1.18) }} aria-hidden="true">
      <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.3-.5 8.1 1.3 10.8.9 1.3 1.9 2.7 3.3 2.7s1.8-.9 3.4-.9 2 .9 3.4.9 2.3-1.3 3.2-2.6c1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.7zM11.5 2.9c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.2.1 2.3-.6 3-1.5z" />
    </svg>
  );
}
