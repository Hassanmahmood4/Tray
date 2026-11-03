import { ShotView } from "@/components/hero/mac-screen";
import { SHOTS } from "@/components/hero/fake-shots";
import { Desk } from "@/components/panel/desk";
import { PanelHeader } from "@/components/panel/panel-parts";
import { material, P, relativeTime, rowY, T } from "@/components/panel/panel-theme";
import { OLDER_ITEMS } from "@/components/try/use-tray-demo";
import { ARRIVALS, CARDS, PANEL, POSES, ROWS, SLOT_LARGE, toTransform, type Pose } from "@/components/story/story-data";

/*
  The story's visual, on the same piece of Mac desktop as the live panel:
  the Tray panel, open and empty at first; screenshots drop into its list one by one.
  Pinned on desktop, GSAP animates the elements marked with js-* classes.
  On mobile and with reduced motion, `frame` renders a static end state per step.
*/
export type StageFrame = 0 | 1;

const STATIC_POSES: Record<StageFrame, Record<string, Pose>> = {
  0: { a: POSES.above, b: POSES.above, c: POSES.above },
  1: { a: POSES.row2, b: POSES.row1, c: POSES.row0 },
};

// Every row in its final place, top to bottom: C, B, A, then the older ones.
// `arrive` is the order each one lands in the tray (the oldest first, C last).
const LIST = [
  ...ROWS.map((row, i) => ({ key: row.card, kind: row.kind, when: row.when, arrive: ARRIVALS.length - 1 - i, thumb: false })),
  ...OLDER_ITEMS.map((item, j) => ({
    key: String(item.id),
    kind: item.kind,
    when: relativeTime(item.takenAt, 0),
    arrive: OLDER_ITEMS.length - 1 - j,
    thumb: true,
  })),
];

export function StoryStage({ frame, count }: { frame?: StageFrame; count: number }) {
  const isStatic = frame !== undefined;
  // Static frames: frame 0 is the empty tray, frame 1 the full list.
  const filled = frame === 1;
  const staticStyle = (shown: boolean) => (isStatic ? { opacity: shown ? 1 : 0 } : {});

  return (
    <Desk>
      {/* Tray panel chrome, as in the list design */}
      <div
        className="js-chrome absolute"
        style={{
          left: PANEL.x,
          top: PANEL.y,
          width: PANEL.w,
          height: PANEL.h,
          padding: P.pad,
          borderRadius: P.radius,
          ...material(),
          color: T.text,
        }}
      >
        <PanelHeader count={count} />
        {/* Empty until the first screenshot lands */}
        <div
          className="js-empty absolute inset-x-0 flex flex-col items-center gap-1 text-center"
          style={{ top: P.pad + P.headerH + 120, ...staticStyle(!filled) }}
        >
          <span className="text-[13px] font-semibold">Nothing here yet</span>
          <span className="text-[12px]" style={{ color: T.sub }}>
            Take a screenshot and it lands here.
          </span>
        </div>

        {/* The list, clipped like the live one. Each new screenshot lands in the top row, so the
            whole list moves down one row per arrival; GSAP moves .js-list and fades rows in. */}
        <div className="absolute overflow-hidden" style={{ left: 0, right: 0, top: P.pad + P.headerH, height: P.listMaxH }}>
          <div className="js-list absolute inset-0">
            {LIST.map((row, f) => (
              <div
                key={row.key}
                className={`js-arrive-${row.arrive} absolute flex items-center gap-3`}
                style={{ left: P.pad + P.thumbInset, top: rowY(f) - P.pad - P.headerH, height: P.rowH, ...staticStyle(filled) }}
              >
                {row.thumb ? (
                  <span
                    className="shrink-0 overflow-hidden"
                    style={{ width: P.thumbW, height: P.thumbH, borderRadius: P.thumbRadius, boxShadow: `0 0 0 0.5px ${T.border}` }}
                  >
                    <ShotView kind={row.kind} crop />
                  </span>
                ) : (
                  // A, B and C: the thumbnail is the card GSAP moves into this gap.
                  <span className="shrink-0" style={{ width: P.thumbW }} />
                )}
                <span className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-medium">{row.when}</span>
                  <span className="text-[11px] tabular-nums" style={{ color: T.sub }}>
                    {SHOTS[row.kind].size}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Screenshot cards */}
      {CARDS.map((card) => {
        const pose = isStatic ? STATIC_POSES[frame][card.id] : undefined;
        return (
          <div
            key={card.id}
            className={`js-card-${card.id} absolute overflow-hidden`}
            style={{
              left: SLOT_LARGE.x,
              top: SLOT_LARGE.y,
              width: SLOT_LARGE.w,
              height: SLOT_LARGE.h,
              // About 5pt once scaled down to a thumbnail
              borderRadius: 20,
              boxShadow: `0 0 0 2px ${T.border}, 0 12px 32px rgba(0,0,0,0.22)`,
              ...(pose ? { transform: toTransform(pose), opacity: pose.opacity } : { opacity: 0 }),
            }}
          >
            <div
              className={`js-inner-${card.id} h-full w-full`}
              style={pose ? { transform: `scale(${pose.inner.scaleX}, ${pose.inner.scaleY})` } : undefined}
            >
              <ShotView kind={card.kind} crop />
            </div>
          </div>
        );
      })}
    </Desk>
  );
}
