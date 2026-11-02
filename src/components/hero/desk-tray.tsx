/*
  The physical space-gray tray resting in front of the laptop, seen from slightly
  above. It is drawn as two layers with the same viewBox so paper sheets can sit
  between them: the back (shadow, back wall, floor) and the front wall, which
  occludes the lower edges of the papers.
*/
import { useId } from "react";

export const TRAY_VIEWBOX = { w: 420, h: 150 };

export function TrayBack({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 420 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`tray-floor${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2e31" />
          <stop offset="1" stopColor="#3b3d40" />
        </linearGradient>
        <linearGradient id={`tray-back${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#55585c" />
          <stop offset="1" stopColor="#3b3d40" />
        </linearGradient>
        <filter id={`tray-shadow${id}`} x="-10%" y="-40%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      {/* Shadow on the desk */}
      <ellipse cx="210" cy="136" rx="200" ry="12" fill="#24262a" opacity="0.32" filter={`url(#tray-shadow${id})`} />

      {/* Back wall and floor */}
      <path d="M44 18 Q44 12 50 12 H370 Q376 12 376 18 V30 H44 Z" fill={`url(#tray-back${id})`} />
      <path d="M44 30 H376 L402 98 H18 Z" fill={`url(#tray-floor${id})`} />
      {/* Inner side walls */}
      <path d="M44 18 L18 86 V98 L44 30 Z" fill="#46484c" />
      <path d="M376 18 L402 86 V98 L376 30 Z" fill="#2a2c2f" />
    </svg>
  );
}

export function TrayFront({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 420 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`tray-front${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a6d72" />
          <stop offset="0.12" stopColor="#4a4c50" />
          <stop offset="1" stopColor="#2f3134" />
        </linearGradient>
      </defs>
      {/* Front wall with a lit top edge */}
      <path d="M12 92 Q12 88 16 88 H404 Q408 88 408 92 V126 Q408 134 400 134 H20 Q12 134 12 126 Z" fill={`url(#tray-front${id})`} />
      <path d="M16 88.6 H404" stroke="#9a9da2" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
