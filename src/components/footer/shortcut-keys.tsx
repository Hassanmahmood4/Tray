"use client";

import { useEffect, useState } from "react";

type Held = { meta: boolean; ctrl: boolean; shift: boolean; four: boolean };
const NONE: Held = { meta: false, ctrl: false, shift: false, four: false };

const KEYS = [
  { id: "meta", glyph: "⌘", name: "Command" },
  { id: "ctrl", glyph: "⌃", name: "Control" },
  { id: "shift", glyph: "⇧", name: "Shift" },
  { id: "four", glyph: "4", name: "4" },
] as const;

/*
  A key-cap display of Cmd Ctrl Shift 4. Each key lights while the visitor
  holds it. (macOS may take the full combination for itself, which is the point.)
*/
export function ShortcutKeys() {
  const [held, setHeld] = useState<Held>(NONE);

  useEffect(() => {
    const read = (e: KeyboardEvent, down: boolean) =>
      setHeld((h) => ({
        meta: e.metaKey,
        ctrl: e.ctrlKey,
        shift: e.shiftKey,
        four: e.code === "Digit4" ? down : h.four,
      }));
    const onDown = (e: KeyboardEvent) => read(e, true);
    const onUp = (e: KeyboardEvent) => read(e, false);
    const reset = () => setHeld(NONE);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", reset);
    };
  }, []);

  return (
    <div>
      <div className="flex gap-2" role="img" aria-label="Keyboard shortcut: Command, Control, Shift, 4">
        {KEYS.map((k) => {
          const on = held[k.id];
          return (
            <kbd
              key={k.id}
              title={k.name}
              className={`flex size-12 items-center justify-center rounded-[10px] border font-sans text-xl font-semibold transition-[background-color,color,transform,box-shadow] duration-100 ${
                on
                  ? "translate-y-[2px] border-ink-blue bg-ink-blue text-paper shadow-[0_1px_0_rgb(34_51_156)]"
                  : "border-space-gray/25 bg-paper-dim text-ink shadow-[0_3px_0_rgb(59_61_64/0.35)]"
              }`}
            >
              {k.glyph}
            </kbd>
          );
        })}
      </div>
      <p className="mt-3 max-w-[32ch] text-sm text-space-gray">
        Cmd Ctrl Shift 4 sends a screenshot straight to the clipboard. Try holding the keys.
      </p>
    </div>
  );
}
