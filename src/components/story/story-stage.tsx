import { ShotView } from "@/components/hero/mac-screen";
import { SHOTS } from "@/components/hero/fake-shots";
import { Desk } from "@/components/panel/desk";
import { PanelHeader } from "@/components/panel/panel-parts";
import { material, P, relativeTime, rowY, T } from "@/components/panel/panel-theme";
import { OLDER_ITEMS } from "@/components/try/use-tray-demo";
import { CARDS, PANEL, POSES, ROWS, SLOT_LARGE, toTransform, type Pose } from "@/components/story/story-data";

/*
  The story's visual, on the same piece of Mac desktop as the live panel:
  a clipboard slot that becomes the Tray panel's list.
  Pinned on desktop, GSAP animates the elements marked with js-* classes.
  On mobile and with reduced motion, `frame` renders a static end state per step.
*/
export type StageFrame = 0 | 1;

const STATIC_POSES: Record<StageFrame, Record<string, Pose>> = {
  0: { a: { ...POSES.crumpled, opacity: 0.45 }, b: POSES.large, c: POSES.above },
  1: { a: POSES.row2, b: POSES.row1, c: POSES.row0 },
};

export function StoryStage({ frame, count }: { frame?: StageFrame; count: number }) {
  const isStatic = frame !== undefined;
  const panelShown = frame === 1;

  return (
    <Desk>
      {/* Clipboard: one slot, one screenshot */}
      <div className="js-clipboard absolute inset-0" style={isStatic ? { opacity: panelShown ? 0 : 1 } : undefined}>
        <p className="absolute text-[13px] font-semibold text-white" style={{ left: SLOT_LARGE.x, top: SLOT_LARGE.y - 30 }}>
          Clipboard
        </p>
        <div
          className="absolute rounded-[14px] border-[1.5px] border-dashed border-white/55"
          style={{ left: SLOT_LARGE.x - 4, top: SLOT_LARGE.y - 4, width: SLOT_LARGE.w + 8, height: SLOT_LARGE.h + 8 }}
        />
      </div>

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
          ...(isStatic ? { opacity: panelShown ? 1 : 0 } : {}),
        }}
      >
        <PanelHeader count={count} />
        {/* Screenshots already in the tray: they slide down a row as each new one arrives, and the list clips like the live one */}
        <div className="absolute overflow-hidden" style={{ left: 0, right: 0, top: P.pad + P.headerH, height: P.listMaxH }}>
          {OLDER_ITEMS.map((item, j) => (
            <div
              key={item.id}
              className="js-older absolute flex items-center gap-3"
              style={{ left: P.pad + P.thumbInset, top: rowY(j + 3) - P.pad - P.headerH, height: P.rowH }}
            >
              <span
                className="shrink-0 overflow-hidden"
                style={{ width: P.thumbW, height: P.thumbH, borderRadius: P.thumbRadius, boxShadow: `0 0 0 0.5px ${T.border}` }}
              >
                <ShotView kind={item.kind} crop />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium">{relativeTime(item.takenAt, 0)}</span>
                <span className="text-[11px] tabular-nums" style={{ color: T.sub }}>
                  {SHOTS[item.kind].size}
                </span>
              </span>
            </div>
          ))}
        </div>
        {ROWS.map((row, i) => (
          // Row text; the thumbnail is the card GSAP moves into the gap on the left.
          <div
            key={row.card}
            className={`js-row-${row.card} absolute flex items-center gap-3`}
            style={{
              left: P.pad + P.thumbInset,
              top: rowY(i),
              height: P.rowH,
              ...(isStatic ? { opacity: panelShown ? 1 : 0 } : {}),
            }}
          >
            <span className="shrink-0" style={{ width: P.thumbW }} />
            <span className="flex flex-col gap-0.5">
              <span className="text-[13px] font-medium">{row.when}</span>
              <span className="text-[11px] tabular-nums" style={{ color: T.sub }}>
                {SHOTS[row.kind].size}
              </span>
            </span>
          </div>
        ))}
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
            {/* Darkens as the card crumples */}
            <div className={`js-crease-${card.id} absolute inset-0 bg-space-gray`} style={{ opacity: pose === STATIC_POSES[0].a ? 0.4 : 0 }} />
          </div>
        );
      })}
    </Desk>
  );
}
