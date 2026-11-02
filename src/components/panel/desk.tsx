import type { ReactNode } from "react";
import { Wallpaper } from "@/components/hero/mac-screen";
import { DESK, T } from "@/components/panel/panel-theme";
import { TrayMark } from "@/components/tray-mark";

/*
  A piece of Mac desktop: wallpaper and the right end of the menu bar. The story
  and "try it" panels sit on it so the menu material has something to pick up
  its color from, and the panel reads as part of macOS rather than a web widget.
*/
export function Desk({ trayIcon, children, className }: { trayIcon?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[18px] ${className ?? ""}`}
      style={{
        width: DESK.w,
        height: DESK.h,
        fontFamily: T.font,
        boxShadow: "0 0 0 1px rgb(36 38 42 / 0.08), 0 2px 4px rgb(36 38 42 / 0.08), 0 24px 60px rgb(36 38 42 / 0.2)",
      }}
    >
      <Wallpaper />
      <div
        className="absolute inset-x-0 top-0 flex items-center justify-end gap-[14px] pr-[14px] text-[13px] font-medium text-white"
        style={{ height: DESK.menuH, background: "rgb(36 38 42 / 0.28)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)" }}
      >
        {trayIcon ?? (
          <span className="flex h-[22px] w-[30px] items-center justify-center rounded-[5px]" aria-hidden="true">
            <TrayMark className="h-[15px] w-auto" />
          </span>
        )}
        <MenuGlyph d="M10.5 18a7.5 7.5 0 1 1 5.3-2.2L21 21" />
        <MenuGlyph d="M2.5 9.5a14 14 0 0 1 19 0M6 13a9 9 0 0 1 12 0M9.5 16.5a4 4 0 0 1 5 0M12 20h.01" />
        <MenuGlyph d="M7 4h10a3 3 0 0 1 0 6H7a3 3 0 0 1 0-6zM7 14h10a3 3 0 0 1 0 6H7a3 3 0 0 1 0-6zM7 7h.01M17 17h.01" />
        <span className="tabular-nums" aria-hidden="true">
          Fri Oct 30&nbsp;&nbsp;9:41 AM
        </span>
      </div>
      {children}
    </div>
  );
}

function MenuGlyph({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[15px] shrink-0"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
