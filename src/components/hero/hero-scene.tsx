"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion";
import { MacBook } from "@/components/hero/macbook";
import { MacScreen, ShotView, type PanelItem } from "@/components/hero/mac-screen";
import { TrayBack, TrayFront } from "@/components/hero/desk-tray";
import { SHOTS } from "@/components/hero/fake-shots";

/*
  The hero loop, one capture every CYCLE ms:
    0     window shows the next screenshot
    700   selection marquee draws over it
    1400  capture: flash, icon drop, card into the large slot, paper copy leaves
    2300  the desktop window switches to the next one
  Paper copies fall out of the panel and land flat in the physical tray.
*/
const CYCLE = 4600;
const T_MARQUEE = 700;
const T_CAPTURE = 1400;
const T_NEXT_WINDOW = 2300;
const PAPER_DELAY = 180;
const MAX_COUNT = 20;
const TILT = 58; // how far papers lie back once they rest in the tray

// The tray's floor center, as a fraction of the tray box.
const TRAY_CENTER = { x: 0.5, y: 0.43 };
const paperWidth = (aspect: number) => Math.min(0.34 * aspect, 0.56); // fraction of tray width

type Paper = { key: number; kind: number; rz: number; dx: number; dy: number };
type Flight = Paper & { from: { x: number; y: number; scale: number } };

const initialItems: PanelItem[] = SHOTS.map((_, i) => ({ key: i, kind: i }));
const initialPapers: Paper[] = [
  { key: -2, kind: 3, rz: -4, dx: -0.06, dy: 0.02 },
  { key: -1, kind: 0, rz: 3, dx: 0.05, dy: -0.01 },
];

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

// Pause the loop in background tabs so papers do not pile up off screen.
function usePageVisible() {
  return useSyncExternalStore(subscribeVisibility, () => document.visibilityState === "visible", () => true);
}

export function HeroScene() {
  const reduced = useReducedMotionSafe();
  const sceneRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const largeSlotRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sceneRef, { amount: 0.25 });
  const visible = usePageVisible();

  const [items, setItems] = useState(initialItems);
  const [opened, setOpened] = useState(false);
  const open = opened || reduced;
  const [upcoming, setUpcoming] = useState(initialItems[7].kind);
  const [marquee, setMarquee] = useState(false);
  const [captures, setCaptures] = useState(0);
  const [count, setCount] = useState(8);
  const [papers, setPapers] = useState(initialPapers);
  const [flights, setFlights] = useState<Flight[]>([]);

  const itemsRef = useRef(items);
  const nextKey = useRef(100);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Open the panel shortly after load, as if the icon was clicked.
  useEffect(() => {
    const t = setTimeout(() => setOpened(true), 600);
    return () => clearTimeout(t);
  }, []);

  // Paper copy: measured from the large slot to the tray each time, so it is right at any size.
  const launchPaper = useCallback((kind: number) => {
    const slot = largeSlotRef.current?.getBoundingClientRect();
    const tray = trayRef.current?.getBoundingClientRect();
    if (!slot || !tray) return;

    const aspect = SHOTS[kind].aspect;
    const startW = aspect >= slot.width / slot.height ? slot.width : slot.height * aspect;
    const endW = tray.width * paperWidth(aspect);
    const key = nextKey.current++;
    const rz = (Math.random() * 2 - 1) * 6;
    const dx = (Math.random() * 2 - 1) * 0.06;
    const dy = (Math.random() * 2 - 1) * 0.03;

    const endX = tray.left + tray.width * (TRAY_CENTER.x + dx);
    const endY = tray.top + tray.height * (TRAY_CENTER.y + dy);
    const startX = slot.left + slot.width / 2;
    const startY = slot.top + slot.height / 2;

    setFlights((f) => [
      ...f,
      { key, kind, rz, dx, dy, from: { x: startX - endX, y: startY - endY, scale: startW / endW } },
    ]);
  }, []);

  const land = useCallback((flight: Flight) => {
    setFlights((f) => f.filter((x) => x.key !== flight.key));
    setPapers((p) => [...p, { key: flight.key, kind: flight.kind, rz: flight.rz, dx: flight.dx, dy: flight.dy }].slice(-4));
  }, []);

  const running = open && inView && visible && !reduced;

  useEffect(() => {
    if (!running) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    const cycle = () => {
      at(T_MARQUEE, () => setMarquee(true));
      at(T_CAPTURE, () => {
        setMarquee(false);
        const kind = itemsRef.current[7].kind;
        const key = nextKey.current++;
        setItems((prev) => [{ key, kind }, ...prev].slice(0, 8));
        setCaptures((c) => c + 1);
        setCount((c) => Math.min(c + 1, MAX_COUNT));
        at(PAPER_DELAY, () => launchPaper(kind));
      });
      at(T_NEXT_WINDOW, () => setUpcoming(itemsRef.current[7].kind));
      at(CYCLE, cycle);
    };
    at(400, cycle);

    return () => {
      timers.forEach(clearTimeout);
      setMarquee(false);
    };
  }, [running, launchPaper]);

  return (
    <div ref={sceneRef} className="relative">
      <MacBook label="A MacBook on a desk. Each time a screenshot is taken, it appears in the Tray panel under the menu bar icon, and a paper copy drops into a tray in front of the laptop.">
        <MacScreen
          state={{ items, count, open, upcoming, marquee, captures, reduced }}
          largeSlotRef={largeSlotRef}
        />
      </MacBook>

      {/* Physical tray: back layer, resting papers, front wall. No z-index on the box itself,
          so flying papers (z-20) pass between its back (z-10) and front (z-30). */}
      <div ref={trayRef} className="absolute right-[4%] -bottom-[13%] aspect-[420/150] w-[32%]">
        <TrayBack className="absolute inset-0 z-10 h-full w-full" />
        <AnimatePresence initial={false}>
          {papers.map((p, i) => (
            <PaperSheet key={p.key} paper={p} faded={papers.length - i > 3} />
          ))}
        </AnimatePresence>
        {flights.map((f) => (
          <FlyingPaper key={f.key} flight={f} onLanded={land} />
        ))}
        <TrayFront className="absolute inset-0 z-30 h-full w-full" />
      </div>
    </div>
  );
}

function paperBox(kind: number, dx: number, dy: number) {
  const aspect = SHOTS[kind].aspect;
  const w = paperWidth(aspect) * 100;
  return {
    width: `${w}%`,
    aspectRatio: aspect,
    left: `${(TRAY_CENTER.x + dx) * 100 - w / 2}%`,
    top: `${(TRAY_CENTER.y + dy) * 100}%`,
    translate: "0 -50%",
  };
}

function PaperFace({ kind }: { kind: number }) {
  return (
    <div className="h-full w-full bg-paper p-[3.5%] shadow-[0_1px_2px_rgb(36_38_42/0.25)]">
      <div className="h-full w-full overflow-hidden">
        <ShotView kind={kind} crop />
      </div>
    </div>
  );
}

function PaperSheet({ paper, faded }: { paper: Paper; faded: boolean }) {
  return (
    <motion.div
      className="absolute z-20"
      style={{ ...paperBox(paper.kind, paper.dx, paper.dy), transformPerspective: 900, rotateX: TILT, rotateZ: paper.rz }}
      initial={false}
      animate={{ opacity: faded ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <PaperFace kind={paper.kind} />
    </motion.div>
  );
}

/*
  A paper copy rendered inside the tray box at its final resting place, then
  transformed back to start over the panel's large card. It slides out a little,
  falls, lies back flat and settles.
*/
function FlyingPaper({ flight, onLanded }: { flight: Flight; onLanded: (f: Flight) => void }) {
  const { from, rz } = flight;
  return (
    <motion.div
      className="pointer-events-none absolute z-20"
      style={{ ...paperBox(flight.kind, flight.dx, flight.dy), transformPerspective: 900 }}
      initial={{ opacity: 0, x: from.x, y: from.y, scale: from.scale, rotateX: 0, rotateZ: 0 }}
      animate={{
        opacity: [0, 1, 1, 1],
        x: [from.x, from.x, 0, 0],
        y: [from.y, from.y + 14, 6, 0],
        scale: [from.scale, from.scale * 0.94, 1, 1],
        rotateX: [0, 6, TILT + 4, TILT],
        rotateZ: [0, rz * 0.3, rz, rz],
      }}
      transition={{ duration: 1.05, times: [0, 0.18, 0.82, 1], ease: ["easeOut", "easeIn", "easeOut"] }}
      onAnimationComplete={() => onLanded(flight)}
    >
      <PaperFace kind={flight.kind} />
    </motion.div>
  );
}
