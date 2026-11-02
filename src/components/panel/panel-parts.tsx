import type { Ref } from "react";
import { T } from "@/components/panel/panel-theme";

/*
  Pieces of the Tray panel at the app's real sizes (points = CSS px here),
  from the list design. Used by the story and the "try it" demo.
*/

// Header: title, muted count, then Clear and the settings gear, as small native buttons.
export function PanelHeader({
  count,
  onClear,
  onSettings,
  settingsRef,
  disabled,
}: {
  count: number;
  onClear?: () => void;
  onSettings?: () => void;
  settingsRef?: Ref<HTMLButtonElement>;
  disabled?: boolean;
}) {
  const live = !!onClear;
  return (
    <div className="flex h-8 items-center justify-between px-1 pb-2">
      <div className="flex items-baseline gap-2">
        <span className="text-[14px] font-semibold" style={{ color: T.text }}>
          Tray
        </span>
        <span className="text-[12px] tabular-nums" style={{ color: T.sub }}>
          {count} {count === 1 ? "screenshot" : "screenshots"}
        </span>
      </div>
      <div className="flex items-center gap-1">
        {live ? (
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-[background-color,opacity] hover:bg-(--tray-btn-hover) disabled:opacity-40"
            style={{ color: T.text, background: T.btnBg }}
          >
            Clear
          </button>
        ) : (
          <span className="rounded-[6px] px-2.5 py-1 text-[12px] font-medium" style={{ color: T.text, background: T.btnBg }}>
            Clear
          </span>
        )}
        {onSettings ? (
          <button
            ref={settingsRef}
            type="button"
            aria-label="Settings"
            onClick={onSettings}
            className="flex size-[26px] items-center justify-center rounded-[6px] transition-colors duration-150 hover:bg-(--tray-btn-hover)"
            style={{ color: T.sub }}
          >
            <GearIcon />
          </button>
        ) : (
          <span className="flex size-[26px] items-center justify-center" style={{ color: T.sub }} aria-hidden="true">
            <GearIcon />
          </span>
        )}
      </div>
    </div>
  );
}

export function CopyIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="8" y="8" width="13" height="13" rx="2.5" />
      <path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function GearIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
