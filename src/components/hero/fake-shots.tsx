import { useId } from "react";

// Placeholder "screenshots", drawn to match the app design (Main.dc.html) exactly.
// Each is an SVG at its own aspect ratio; thumbnails center-crop them with
// preserveAspectRatio="slice".

type ShotProps = { crop?: boolean };

function Svg({ w, h, crop, children }: { w: number; h: number; crop?: boolean; children: React.ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio={crop ? "xMidYMid slice" : "xMidYMid meet"}
      className="block h-full w-full"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

// Code editor: 316 x 190, the design's large card.
export function EditorShot({ crop }: ShotProps) {
  // [indent, [width, color]...] per line
  const rows: [number, [number, string][]][] = [
    [0, [[34, "#C678DD"], [60, "#61AFEF"], [28, "#ABB2BF"]]],
    [14, [[40, "#E5C07B"], [90, "#98C379"]]],
    [14, [[22, "#C678DD"], [70, "#ABB2BF"], [30, "#D19A66"]]],
    [28, [[54, "#61AFEF"], [44, "#98C379"]]],
    [28, [[80, "#ABB2BF"]]],
    [14, [[18, "#ABB2BF"]]],
    [0, [[34, "#C678DD"], [48, "#E06C75"], [64, "#98C379"]]],
    [14, [[100, "#ABB2BF"]]],
  ];
  const side = [37, 28, 41, 32, 23];
  return (
    <Svg w={316} h={190} crop={crop}>
      <rect width="316" height="190" fill="#1C1C22" />
      <rect width="316" height="20" fill="#2A2A31" />
      {["#FF5F57", "#FEBC2E", "#28C840"].map((c, i) => (
        <circle key={c} cx={12.5 + i * 12} cy={10} r={3.5} fill={c} />
      ))}
      <rect y="20" width="62" height="170" fill="#202027" />
      {side.map((w, i) => (
        <rect key={i} x="8" y={30 + i * 11} width={w} height="4" rx="2" fill={i === 2 ? "#4B5BD6" : "#3A3A44"} />
      ))}
      {rows.map(([indent, parts], r) => {
        let x = 76 + indent;
        return parts.map(([w, c], k) => {
          const el = <rect key={`${r}-${k}`} x={x} y={32 + r * 12} width={w} height="5" rx="2" fill={c} />;
          x += w + 5;
          return el;
        });
      })}
    </Svg>
  );
}

export function ChartShot({ crop }: ShotProps) {
  const bars = [0.35, 0.6, 0.45, 0.85, 0.55];
  const bw = (80 - 4 * 6) / 5;
  return (
    <Svg w={100} h={100} crop={crop}>
      <rect width="100" height="100" fill="#FFFFFF" />
      {bars.map((h, i) => (
        <rect key={i} x={10 + i * (bw + 6)} y={92 - h * 80} width={bw} height={h * 80} rx="2" fill={i === 3 ? "#3B6FE0" : "#8FB3F5"} />
      ))}
    </Svg>
  );
}

export function ChatShot({ crop }: ShotProps) {
  const rows: [boolean, number][] = [[false, 0.6], [true, 0.55], [false, 0.72], [true, 0.4]];
  return (
    <Svg w={100} h={100} crop={crop}>
      <rect width="100" height="100" fill="#F2F2F7" />
      {rows.map(([right, f], i) => {
        const w = f * 84;
        return <rect key={i} x={right ? 92 - w : 8} y={12 + i * 20} width={w} height="14" rx="7" fill={right ? "#3D8BFD" : "#E1E1E8"} />;
      })}
    </Svg>
  );
}

export function DocShot({ crop }: ShotProps) {
  const tw = (84 - 10) / 3;
  return (
    <Svg w={100} h={100} crop={crop}>
      <rect width="100" height="100" fill="#FFFFFF" />
      <rect width="100" height="14" fill="#1F2937" />
      <rect x="8" y="22" width="84" height="34" rx="4" fill="#FDE68A" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={8 + i * (tw + 5)} y="64" width={tw} height="26" rx="3" fill="#E5E7EB" />
      ))}
    </Svg>
  );
}

export function TerminalShot({ crop }: ShotProps) {
  const rows: [number, string][] = [
    [0.5, "#34D399"], [0.8, "#6B7280"], [0.65, "#6B7280"], [0.4, "#34D399"], [0.75, "#6B7280"], [0.12, "#E5E7EB"],
  ];
  return (
    <Svg w={100} h={100} crop={crop}>
      <rect width="100" height="100" fill="#0E0E10" />
      {rows.map(([w, c], i) => (
        <rect key={i} x="10" y={10 + i * 10} width={w * 80} height="4" rx="2" fill={c} />
      ))}
    </Svg>
  );
}

export function ShapesShot({ crop }: ShotProps) {
  return (
    <Svg w={100} h={100} crop={crop}>
      <rect width="100" height="100" fill="#ECE7DF" />
      <circle cx="33" cy="35" r="19" fill="#E2725B" />
      <rect x="40" y="40" width="44" height="30" rx="6" fill="#2F5D50" />
      <rect x="14" y="84" width="50" height="4" rx="2" fill="#9A8F80" />
    </Svg>
  );
}

export function SheetShot({ crop }: ShotProps) {
  const cw = 100 / 3;
  return (
    <Svg w={100} h={100} crop={crop}>
      <rect width="100" height="100" fill="#FFFFFF" />
      <rect width="100" height="20" fill="#D1FAE5" />
      <rect x={cw} y="40" width={cw} height="20" fill="#FEF3C7" />
      {[20, 40, 60, 80].map((y) => (
        <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#E5E7EB" strokeWidth="1" />
      ))}
      {[cw, cw * 2].map((x) => (
        <line key={x} x1={x} x2={x} y1="0" y2="100" stroke="#E5E7EB" strokeWidth="1" />
      ))}
    </Svg>
  );
}

export function PhotoShot({ crop }: ShotProps) {
  const sky = `photo-sky${useId()}`;
  return (
    <Svg w={120} h={90} crop={crop}>
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8EC5F4" />
          <stop offset="1" stopColor="#DCEEFC" />
        </linearGradient>
      </defs>
      <rect width="120" height="90" fill={`url(#${sky})`} />
      <circle cx="88" cy="24" r="9" fill="#FFE29A" />
      <path d="M0 60 L26 36 L44 52 L66 30 L94 56 L120 42 V90 H0 Z" fill="#6C8CB8" />
      <path d="M0 70 L30 54 L58 66 L86 50 L120 64 V90 H0 Z" fill="#3D5A80" />
      <path d="M0 80 Q40 70 80 78 T120 76 V90 H0 Z" fill="#4E7D55" />
    </Svg>
  );
}

// The pool the hero cycles through. `aspect` is width / height of the capture.
// Eight kinds: one large card, six in the grid, and one waiting in the desktop window.
export const SHOTS = [
  { kind: "editor", Shot: EditorShot, aspect: 316 / 190, size: "1440 × 900" },
  { kind: "chart", Shot: ChartShot, aspect: 1, size: "680 × 680" },
  { kind: "chat", Shot: ChatShot, aspect: 1, size: "680 × 680" },
  { kind: "doc", Shot: DocShot, aspect: 1, size: "680 × 680" },
  { kind: "terminal", Shot: TerminalShot, aspect: 1, size: "680 × 680" },
  { kind: "shapes", Shot: ShapesShot, aspect: 1, size: "680 × 680" },
  { kind: "sheet", Shot: SheetShot, aspect: 1, size: "680 × 680" },
  { kind: "photo", Shot: PhotoShot, aspect: 4 / 3, size: "1200 × 900" },
] as const;
