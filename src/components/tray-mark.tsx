// The Tray glyph from the app design: an inbox tray with two sheets above it.
export function TrayMark({ className, ...rest }: { className?: string; "data-tray-logo"?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path d="M4 13.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5" />
      <path d="M4 13.5h4.2l1.4 2.3h4.8l1.4-2.3H20" />
      <path d="M7 10.5h10" />
      <path d="M8.5 7h7" />
    </svg>
  );
}
