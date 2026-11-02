"use client";

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { animate, AnimatePresence, type Variants, motion, useMotionValue, useTransform } from "framer-motion";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion";
import { SHOTS } from "@/components/hero/fake-shots";
import { ShotView } from "@/components/hero/mac-screen";
import { TrayMark } from "@/components/tray-mark";
import { Desk } from "@/components/panel/desk";
import { DESK, material, P, relativeTime, T } from "@/components/panel/panel-theme";
import { CheckIcon, CloseIcon, CopyIcon, PanelHeader } from "@/components/panel/panel-parts";
import { CLEANUPS, LIMITS, type DemoItem, type TrayDemo } from "@/components/try/use-tray-demo";

/*
  The interactive Tray panel at the end of the story, on a piece of Mac desktop.
  A native menu-style list (Tray/design/source/ListOption.dc.html): one row per
  screenshot with a thumbnail, when it was taken and its pixel size.

  Gestures, as in the app:
  - Hover or focus a row: it highlights and shows Pin, Copy and Delete.
    Delete or Backspace deletes, P pins, Cmd+C copies, Up and Down move between rows.
  - Mouse drag: a drag image of the thumbnail follows the pointer, as macOS
    does; the row stays put, faded, with a faint outline. Dropping outside the
    panel is a refused drop here, so it goes "poof".
  - The list scrolls (trackpad, wheel, or Up and Down on a focused row). About
    five and a half rows show, so the cut-off row hints at more.
  - Swipe sideways (trackpad or touch): the row follows and fades; past the
    threshold it flies off.
  - The gear opens Settings in the panel; Back or Esc returns to the list.
  - The Tray icon in the menu bar opens and closes the panel; so do Esc and a
    click outside. Every capture makes the icon drop and settle.
*/

const SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;
const SWIPE_OUT = 90;

type Poof = { id: number; x: number; y: number };

// Panel open: fade and scale 96% to 100% from the icon, contents rise 5pt, 20ms apart.
// Close is quicker, with a slight scale down. The panel stays mounted so rows keep their state.
const panelMotion: Variants = {
  open: {
    opacity: 1,
    scale: 1,
    visibility: "visible" as const,
    transition: {
      type: "spring",
      stiffness: 420,
      damping: 34,
      staggerChildren: 0.02,
      delayChildren: 0.03,
    },
  },
  closed: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.15 },
    transitionEnd: { visibility: "hidden" as const },
  },
  openReduced: {
    opacity: 1,
    scale: 1,
    visibility: "visible" as const,
    transition: { duration: 0.15 },
  },
};
const rise: Variants = {
  open: { opacity: 1, y: 0, transition: SPRING },
  openReduced: { opacity: 1, y: 0, transition: { duration: 0 } },
  // Reset only once the panel has faded out.
  closed: { opacity: 0, y: 5, transition: { delay: 0.15, duration: 0 } },
};

export function TryPanel({ demo, scale = 1, active = true }: { demo: TrayDemo; scale?: number; active?: boolean }) {
  const { items, now, undo, exits, captures, freshId, settings, remove, clearAll, restore, togglePin, unpinAll } = demo;
  const pinnedCount = items.filter((i) => i.pinned).length;
  const clearable = items.length - pinnedCount;
  const onTogglePin = (item: DemoItem) => {
    togglePin(item.id);
    setStatus(item.pinned ? "Unpinned" : "Pinned. It stays until you delete it.");
  };
  const panelRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [open, setOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const gearRef = useRef<HTMLButtonElement>(null);
  const closeSettings = () => {
    setSettingsOpen(false);
    requestAnimationFrame(() => gearRef.current?.focus());
  };
  const [poofs, setPoofs] = useState<Poof[]>([]);
  const poofId = useRef(0);
  const [status, setStatus] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionSafe();

  const poofAt = (clientX: number, clientY: number) => {
    const r = panelRef.current?.getBoundingClientRect();
    if (!r) return;
    const id = ++poofId.current;
    // Relative to the desk, which is the positioned root.
    setPoofs((p) => [...p, { id, x: (clientX - r.left) / scale + DESK.panelX, y: (clientY - r.top) / scale + DESK.panelY }]);
    setTimeout(() => setPoofs((p) => p.filter((x) => x.id !== id)), 400);
  };

  const onCopy = () => setStatus("Copied to the clipboard");
  const onDelete = (id: number, style: "fade" | "none") => {
    remove(id, { kind: style });
    setStatus("Screenshot deleted. Press Command Z to undo.");
  };

  // Esc and clicks outside close the panel, as in the app. Controls marked
  // data-tray-keep-open (the "Take a screenshot" button) don't count as outside.
  useEffect(() => {
    if (!open || !active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Esc steps back out of Settings first, then closes the panel.
      if (settingsOpen) {
        closeSettings();
        return;
      }
      setOpen(false);
      if (panelRef.current?.contains(document.activeElement)) iconRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      if (panelRef.current?.contains(t) || iconRef.current?.contains(t) || t.closest?.("[data-tray-keep-open]")) return;
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open, active, settingsOpen]);

  const shown = open ? (reduced ? "openReduced" : "open") : "closed";
  // A new capture scrolls the list back to the top so it is seen arriving.
  useEffect(() => {
    if (captures > 0) listRef.current?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [captures, reduced]);

  return (
    <Desk
      trayIcon={
        <button
          ref={iconRef}
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Tray"
          aria-expanded={open}
          aria-controls={panelId}
          className="flex h-[22px] w-[30px] items-center justify-center rounded-[5px] transition-colors duration-150 hover:bg-white/15"
          style={open ? { background: "rgb(255 255 255 / 0.26)" } : undefined}
        >
          {/* Drop-and-settle each time a screenshot is caught */}
          <motion.span
            key={captures}
            className="flex"
            initial={false}
            animate={captures > 0 && !reduced ? { y: [0, 2, 0] } : undefined}
            transition={{ duration: 0.3, times: [0, 0.35, 1], ease: "easeOut" }}
          >
            <TrayMark className="h-[15px] w-auto" />
          </motion.span>
        </button>
      }
    >
      {!open && (
        <p className="absolute inset-x-10 top-1/2 -translate-y-1/2 text-center text-[13px] text-white/90" aria-hidden="true">
          Closed. Click the tray icon in the menu bar to open it again.
        </p>
      )}

      <motion.div
        ref={panelRef}
        id={panelId}
        className="absolute flex flex-col p-3"
        initial={false}
        animate={shown}
        variants={panelMotion}
        inert={!open}
        style={{
          left: DESK.panelX,
          top: DESK.panelY,
          width: P.w,
          transformOrigin: "30% -12px",
          borderRadius: P.radius,
          ...material(),
          color: T.text,
          fontFamily: T.font,
        }}
        role="region"
        aria-label="Tray panel demo"
      >
        {settingsOpen ? (
          <SettingsView
            reduced={reduced}
            count={items.length}
            pinnedCount={pinnedCount}
            settings={settings}
            onBack={closeSettings}
            onUnpinAll={() => {
              unpinAll();
              setStatus("All screenshots unpinned");
            }}
            onClearAll={() => {
              clearAll();
              closeSettings();
              setStatus("Screenshots cleared. Pinned ones stay. Press Command Z to undo.");
            }}
          />
        ) : (
          <>
            <motion.div variants={rise}>
              <PanelHeader
                count={items.length}
                disabled={clearable === 0}
                onClear={() => {
                  clearAll();
                  if (clearable) setStatus("Screenshots cleared. Pinned ones stay. Press Command Z to undo.");
                }}
                settingsRef={gearRef}
                onSettings={() => setSettingsOpen(true)}
              />
            </motion.div>

            {items.length === 0 ? (
              <EmptyState reduced={reduced} open={open} />
            ) : (
              <motion.div
                ref={listRef}
                variants={rise}
                className="tray-scroll -mr-2 flex flex-col overflow-y-auto overscroll-contain pt-1 pr-2"
                style={{ gap: P.rowGap, maxHeight: P.listMaxH }}
              >
                <AnimatePresence custom={exits.current} initial={false} mode="popLayout">
                  {items.map((item) => (
                    <ListRow
                      key={item.id}
                      item={item}
                      fresh={item.id === freshId}
                      now={now}
                      scale={scale}
                      reduced={reduced}
                      exits={exits.current}
                      panelRef={panelRef}
                      onCopy={onCopy}
                      onPoof={poofAt}
                      onDelete={(style) => onDelete(item.id, style)}
                      onTogglePin={() => onTogglePin(item)}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {/* The Undo bar after a delete */}
            <AnimatePresence initial={false} mode="popLayout">
              {undo && (
                <motion.div
                  key="undo"
                  className="mt-2 flex h-9 items-center justify-between rounded-[8px] py-1.5 pr-1.5 pl-3 text-[12px]"
                  style={{ background: T.fillBg }}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={SPRING}
                >
                  <span>{undo.removed === 1 ? "Screenshot deleted" : `${undo.removed} screenshots deleted`}</span>
                  <button
                    type="button"
                    onClick={() => {
                      restore();
                      setStatus("Restored");
                    }}
                    className="rounded-[6px] px-3 py-1 text-[12px] font-semibold text-white hover:brightness-110"
                    style={{ background: T.link }}
                  >
                    Undo
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </motion.div>

      {/* Poof bursts sit outside the panel */}
      {poofs.map((p) => (
        <PoofBurst key={p.id} x={p.x} y={p.y} />
      ))}

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </Desk>
  );
}

function ListRow({
  item,
  fresh,
  now,
  scale,
  reduced,
  panelRef,
  exits,
  onCopy,
  onDelete,
  onTogglePin,
  onPoof,
}: {
  item: DemoItem;
  fresh: boolean;
  now: number;
  scale: number;
  reduced: boolean;
  panelRef: React.RefObject<HTMLDivElement | null>;
  exits: Map<number, { kind: "fade" | "none"; delay?: number }>;
  onCopy: () => void;
  onDelete: (style: "fade" | "none") => void;
  onTogglePin: () => void;
  onPoof: (x: number, y: number) => void;
}) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [swiping, setSwiping] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0);
  // Drag image position, in viewport coordinates.
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const lift = useMotionValue(1);
  const fade = useMotionValue(1);
  // Swipes fade the row as it travels; a drag-out keeps it solid.
  const dragMode = useRef(false);
  const swipeOpacity = useTransform(x, (v) => (dragMode.current ? 1 : 1 - Math.min(Math.abs(v) / 220, 0.85)));
  const opacity = useTransform([fade, swipeOpacity], ([a, b]: number[]) => a * b);

  const gesture = useRef<{ mode: "pending" | "drag" | "swipe"; sx: number; sy: number; touch: boolean } | null>(null);

  const settle = () => {
    animate(x, 0, SPRING);
    animate(lift, 1, SPRING);
  };

  const flyOff = (dir: number) => {
    animate(x, dir * 380, { duration: 0.22, ease: [0.4, 0, 1, 1] });
    animate(fade, 0, { duration: 0.22 }).then(() => onDelete("none"));
  };

  const copy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1000);
    if (!reduced) animate(lift, [1, 0.97, 1], { duration: 0.3 });
  };

  // Trackpad two-finger swipe arrives as horizontal wheel deltas.
  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    let idle: ReturnType<typeof setTimeout>;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      x.set(x.get() - e.deltaX / scale);
      clearTimeout(idle);
      idle = setTimeout(() => {
        const v = x.get();
        if (Math.abs(v) > SWIPE_OUT) flyOff(Math.sign(v));
        else animate(x, 0, SPRING);
      }, 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(idle);
    };
    // flyOff only closes over stable motion values and onDelete
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    gesture.current = { mode: "pending", sx: e.clientX, sy: e.clientY, touch: e.pointerType !== "mouse" };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const dx = (e.clientX - g.sx) / scale;
    const dy = (e.clientY - g.sy) / scale;
    if (g.mode === "pending") {
      if (Math.hypot(dx, dy) < 5) return;
      if (g.touch) {
        // Touch: horizontal moves swipe, vertical ones belong to page scrolling.
        if (Math.abs(dx) < Math.abs(dy)) {
          gesture.current = null;
          return;
        }
        g.mode = "swipe";
        setSwiping(true);
      } else {
        g.mode = "drag";
        dragMode.current = true;
        setDragging(true);
      }
    }
    if (g.mode === "drag") {
      gx.set(e.clientX);
      gy.set(e.clientY);
    } else {
      x.set(dx);
    }
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.mode === "pending") return;
    if (g.mode === "swipe") {
      setSwiping(false);
      const v = x.get();
      if (Math.abs(v) > SWIPE_OUT) flyOff(Math.sign(v));
      else animate(x, 0, SPRING);
      return;
    }
    setDragging(false);
    dragMode.current = false;
    const r = panelRef.current?.getBoundingClientRect();
    const outside = r && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (outside) {
      onPoof(e.clientX, e.clientY);
      fade.set(0);
      onDelete("none");
    } else {
      settle();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onDelete("fade");
    } else if (e.key.toLowerCase() === "p" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      onTogglePin();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
      e.preventDefault();
      copy();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      // Up and Down move between rows, as in a native list.
      e.preventDefault();
      const rows = [...(panelRef.current?.querySelectorAll<HTMLElement>("[data-tray-row]") ?? [])];
      const i = rows.indexOf(e.currentTarget);
      rows[i + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
    }
  };

  const active = hover || focus || dragging;
  const time = relativeTime(item.takenAt, now);
  const shot = SHOTS[item.kind];

  return (
    <motion.div
      layout
      className="relative"
      style={{ height: P.rowH, zIndex: dragging ? 50 : active ? 2 : 1 }}
      custom={exits}
      variants={{
        enter: reduced ? { opacity: 0 } : { opacity: 0, y: -12 },
        shown: { opacity: 1, y: 0 },
        gone: (m: typeof exits) => {
          const e = m.get(item.id);
          if (e?.kind === "none") return { opacity: 0, transition: { duration: 0 } };
          return { opacity: 0, transition: { duration: 0.18, delay: e?.delay ?? 0 } };
        },
      }}
      initial="enter"
      animate="shown"
      exit="gone"
      transition={reduced ? { duration: 0.15, layout: { duration: 0 } } : SPRING}
    >
      {/* Faint outline left in the slot while the row is dragged or swiped */}
      <div
        className={`absolute inset-0 border border-dashed transition-opacity ${dragging || swiping ? "opacity-100" : "opacity-0"}`}
        style={{ borderColor: T.sub, borderRadius: P.rowRadius }}
      />
      <motion.div
        ref={rowRef}
        data-tray-row
        tabIndex={0}
        role="group"
        aria-label={`Screenshot, ${time}, ${shot.size}${item.pinned ? ", pinned" : ""}`}
        className={`relative flex h-full cursor-grab touch-pan-y items-center gap-3 p-2 outline-offset-1 select-none active:cursor-grabbing ${dragging ? "[&>*]:opacity-40" : ""}`}
        style={{
          x,
          scale: lift,
          opacity,
          borderRadius: P.rowRadius,
          // The row highlights like a menu item and fades while its drag image is out.
          background: active && !dragging ? T.rowHover : "transparent",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          gesture.current = null;
          dragMode.current = false;
          setDragging(false);
          setSwiping(false);
          settle();
        }}
        onHoverStart={() => setHover(true)}
        onHoverEnd={() => setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocus(false);
        }}
        onKeyDown={onKeyDown}
      >
        <div
          className="shrink-0 overflow-hidden transition-shadow duration-200"
          style={{
            width: P.thumbW,
            height: P.thumbH,
            borderRadius: P.thumbRadius,
            // A new capture gets a blue ring for a moment.
            boxShadow: fresh ? `0 0 0 2px ${T.link}` : `0 0 0 0.5px ${T.border}`,
          }}
        >
          <ShotView kind={item.kind} crop />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-[13px] font-medium">
            {time}
            {item.pinned && (
              <span style={{ color: T.sub }} aria-hidden="true">
                <PinIcon filled size={10} />
              </span>
            )}
          </span>
          <span className="text-[11px] tabular-nums" style={{ color: T.sub }}>
            {shot.size}
          </span>
        </div>

        <div className={`flex shrink-0 gap-1 transition-opacity duration-150 ${active ? "opacity-100" : "opacity-0"}`}>
          <IconButton label={item.pinned ? "Unpin screenshot" : "Pin screenshot"} pressed={!!item.pinned} onClick={onTogglePin}>
            <PinIcon filled={!!item.pinned} />
          </IconButton>
          <IconButton label={copied ? "Copied" : "Copy screenshot"} onClick={copy}>
            {copied ? <CheckIcon /> : <CopyIcon />}
          </IconButton>
          <IconButton label="Delete screenshot" onClick={() => onDelete("fade")}>
            <CloseIcon />
          </IconButton>
        </div>
      </motion.div>

      {/* The drag image: the thumbnail under the pointer, drawn above everything so the list can't clip it */}
      {dragging &&
        createPortal(
          <motion.div
            className="pointer-events-none fixed top-0 left-0 z-[100] overflow-hidden"
            style={{
              x: gx,
              y: gy,
              translateX: "-50%",
              translateY: "-60%",
              width: P.thumbW * scale,
              height: P.thumbH * scale,
              borderRadius: P.thumbRadius * scale,
              boxShadow: "0 0 0 0.5px rgba(0,0,0,0.2), 0 10px 24px rgba(0,0,0,0.3)",
            }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 0.92, scale: 1 }}
            transition={{ duration: 0.12 }}
          >
            <ShotView kind={item.kind} crop />
          </motion.div>,
          document.body,
        )}
    </motion.div>
  );
}

function PinIcon({ filled = false, size = 12 }: { filled?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 3h6l-1 6 4 4H6l4-4z" />
      <path d="M12 13v8" fill="none" />
    </svg>
  );
}

function IconButton({
  label,
  onClick,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-pressed={pressed}
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-[26px] items-center justify-center rounded-[6px] transition-[transform,background-color] hover:bg-(--tray-btn-hover) active:scale-90"
      style={{ background: T.btnBg, color: T.text }}
    >
      {children}
    </button>
  );
}

function EmptyState({ reduced, open }: { reduced: boolean; open: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
      <motion.div
        className="flex size-14 items-center justify-center rounded-[18px]"
        style={{ background: T.tileBg, color: T.sub }}
        initial={false}
        // Bobs once each time the panel opens.
        key={String(open)}
        animate={reduced || !open ? undefined : { y: [0, -5, 0] }}
        transition={{ duration: 0.5, ease: "easeOut", delay: 0.15 }}
      >
        <TrayMark className="size-7" />
      </motion.div>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold" style={{ color: T.text }}>
          Nothing here yet
        </span>
        <span className="text-[12px]" style={{ color: T.sub }}>
          Take a screenshot and it lands here.
        </span>
      </div>
      <span className="rounded-full px-2.5 py-[3px] text-[11px]" style={{ color: T.sub, background: T.btnBg }}>
        ⌘ ⇧ 4
      </span>
    </div>
  );
}

function PoofBurst({ x, y }: { x: number; y: number }) {
  const puffs = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      dx: Math.cos(a) * 30,
      dy: Math.sin(a) * 30,
      s: 0.6 + (i % 3) * 0.25,
    };
  });
  return (
    <div className="pointer-events-none absolute" style={{ left: x, top: y }} aria-hidden="true">
      {puffs.map((p, i) => (
        <motion.span
          key={i}
          className="absolute -top-2 -left-2 size-4 rounded-full bg-space-gray/50"
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 0.9 }}
          animate={{ x: p.dx, y: p.dy, scale: p.s, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
    </div>
  );
}

/*
  Settings, from the app spec: history limit, auto-cleanup, launch at login, clear all.
  Laid out like a macOS settings pane: grouped rows, pop-up buttons and a switch.
  It takes the list's place in the panel; its contents slide in from the right.
*/
function SettingsView({
  reduced,
  count,
  pinnedCount,
  settings,
  onBack,
  onUnpinAll,
  onClearAll,
}: {
  reduced: boolean;
  count: number;
  pinnedCount: number;
  onUnpinAll: () => void;
  settings: TrayDemo["settings"];
  onBack: () => void;
  onClearAll: () => void;
}) {
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => backRef.current?.focus({ preventScroll: true }), []);

  return (
    <motion.div
      className="overflow-hidden"
      style={{ color: T.text }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ duration: 0.15 }}
      role="group"
      aria-label="Settings"
    >
      <motion.div
        className="flex flex-col gap-3"
        initial={reduced ? false : { x: 16 }}
        animate={{ x: 0 }}
        exit={reduced ? undefined : { x: 16 }}
        transition={SPRING}
      >
        <div className="relative flex h-6 items-center justify-center">
          <button
            ref={backRef}
            type="button"
            onClick={onBack}
            className="absolute left-0 flex h-6 items-center gap-0.5 rounded-full pr-2.5 pl-1.5 text-[13px] transition-colors hover:bg-(--tray-btn-hover)"
            style={{ color: T.link }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
            Tray
          </button>
          <span className="text-[14px] font-semibold">Settings</span>
        </div>

        <Group>
          <Row label="Keep the last" htmlFor="set-limit">
            <PopUp id="set-limit" value={String(settings.limit)} onChange={(v) => settings.setLimit(Number(v))}>
              {LIMITS.map((n) => (
                <option key={n} value={n}>
                  {n} screenshots
                </option>
              ))}
            </PopUp>
          </Row>
          <Row label="Remove old screenshots" htmlFor="set-cleanup">
            <PopUp id="set-cleanup" value={settings.cleanup} onChange={(v) => settings.setCleanup(v as (typeof CLEANUPS)[number])}>
              {CLEANUPS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </PopUp>
          </Row>
        </Group>
        <p className="-mt-1.5 px-1 text-[11px] leading-snug" style={{ color: T.sub }}>
          Pinned screenshots never drop off and Clear All leaves them. Hover a row and press the pin, or press P.
        </p>

        <Group>
          <Row label="Launch at login" htmlFor="set-login">
            <Switch id="set-login" checked={settings.launchAtLogin} onChange={settings.setLaunchAtLogin} />
          </Row>
        </Group>

        <Group>
          <Row label={pinnedCount === 1 ? "1 pinned" : `${pinnedCount} pinned`}>
            <button
              type="button"
              onClick={onUnpinAll}
              disabled={pinnedCount === 0}
              className="rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-[background-color,opacity] hover:bg-(--tray-btn-hover) disabled:opacity-40"
              style={{ background: T.btnBg, color: T.text }}
            >
              Unpin All
            </button>
          </Row>
          <Row label={count === 1 ? "1 screenshot saved" : `${count} screenshots saved`}>
            <button
              type="button"
              onClick={onClearAll}
              disabled={count - pinnedCount === 0}
              className="rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-[background-color,opacity] hover:bg-(--tray-btn-hover) disabled:opacity-40"
              style={{ background: T.btnBg, color: T.danger }}
            >
              Clear All
            </button>
          </Row>
        </Group>

        <p className="px-1 text-[11px]" style={{ color: T.sub }}>
          Screenshots stay on this Mac. Nothing is uploaded.
        </p>
      </motion.div>
    </motion.div>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[10px] px-3 [&>*+*]:border-t" style={{ background: T.tileBg, borderColor: T.border }}>
      {children}
    </div>
  );
}

function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex h-10 items-center justify-between gap-3 text-[13px]" style={{ borderColor: T.border }}>
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
      {children}
    </div>
  );
}

// A native select dressed as a macOS pop-up button, so keyboard and screen readers get the real control.
function PopUp({ id, value, onChange, children }: { id: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <span className="relative inline-flex">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[24px] cursor-pointer appearance-none rounded-[6px] pr-7 pl-2.5 text-[12px] outline-offset-2"
        style={{ background: T.btnBg, color: T.text }}
      >
        {children}
      </select>
      <svg
        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"
        width="9"
        height="12"
        viewBox="0 0 9 12"
        fill="none"
        stroke="currentColor"
        style={{ color: T.text }}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M1.5 4.5L4.5 1.5l3 3M1.5 7.5l3 3 3-3" />
      </svg>
    </span>
  );
}

function Switch({ id, checked, onChange }: { id: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors duration-200 outline-offset-2"
      style={{ background: checked ? T.link : T.track }}
    >
      <motion.span
        className="absolute top-[2px] left-[2px] size-[18px] rounded-full bg-white"
        style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.35)" }}
        animate={{ x: checked ? 16 : 0 }}
        transition={SPRING}
      />
    </button>
  );
}
