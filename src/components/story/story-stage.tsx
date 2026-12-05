import { ShotView } from "@/components/hero/mac-screen";
import { LIFT, POSES, STAGE_ASPECT, TILE_ASPECT, TILE_W, TILES, type Pose, type TileId } from "@/components/story/story-data";

/*
  Screenshot tiles on the aluminum. Pinned on desktop, GSAP moves the elements
  marked with js-* classes. On mobile and with reduced motion, `frame` renders
  the end state of one story step instead.
*/
export type StageFrame = 0 | 1 | 2;

const STATIC: Record<StageFrame, Record<TileId, Pose>> = {
  0: { ...POSES.replaced, a: POSES.pushed },
  1: POSES.stack,
  2: { ...POSES.fan, a: { ...POSES.fan.a, y: POSES.fan.a.y + LIFT.y, scale: LIFT.scale } },
};

const show = (on: boolean) => ({ opacity: on ? 1 : 0 });

export function StoryStage({ frame, label }: { frame?: StageFrame; label?: string }) {
  const isStatic = frame !== undefined;
  // Text that only shows in some steps: GSAP fades it when pinned.
  const only = (f: StageFrame) => (isStatic ? show(frame === f) : { opacity: 0 });

  return (
    <div className="relative w-full" style={{ aspectRatio: STAGE_ASPECT }}>
      {label && (
        <p className="absolute top-[10%] left-1/2 -translate-x-1/2 text-base font-medium text-space-gray" aria-hidden="true">
          {label}
        </p>
      )}

      {TILES.map((t) => {
        const p = isStatic ? STATIC[frame][t.id] : undefined;
        const lifted = frame === 2 && t.id === "a";
        return (
          <div
            key={t.id}
            className={`js-track-${t.id} pointer-events-none absolute inset-0`}
            style={p ? { transform: `translate(${p.x}%, ${p.y}%)` } : { opacity: 0 }}
          >
            <div
              className={`js-tile-${t.id} absolute top-1/2 left-1/2`}
              style={{ width: `${TILE_W}%`, aspectRatio: TILE_ASPECT, translate: "-50% -50%", ...(p ? { transform: `scale(${p.scale})` } : {}) }}
            >
              {/* The screenshot */}
              <div
                className={`js-face-${t.id} absolute inset-0 overflow-hidden rounded-[10px] bg-paper shadow-[0_0_0_1px_rgb(36_38_42/0.14),0_1px_2px_rgb(36_38_42/0.12),0_18px_36px_-16px_rgb(36_38_42/0.5)]`}
                style={p ? show(!p.replaced) : undefined}
              >
                <ShotView kind={t.kind} crop />
              </div>
              {/* Once replaced, only a faint outline is left */}
              <div
                className={`js-outline-${t.id} absolute inset-0 rounded-[10px] border border-dashed border-space-gray/45`}
                style={p ? show(p.replaced) : { opacity: 0 }}
              />
              {t.id === "a" && (
                <>
                  <div className="js-ring absolute -inset-[3px] rounded-[13px] ring-[5px] ring-ink-blue" style={isStatic ? show(lifted) : { opacity: 0 }} />
                  <svg
                    viewBox="0 0 24 24"
                    className="js-pointer absolute right-[12%] bottom-[-14%] w-[14%]"
                    style={isStatic ? show(lifted) : { opacity: 0 }}
                    aria-hidden="true"
                  >
                    <path d="M5 3l14 8-6 1.5L10 19z" fill="#24262A" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" />
                  </svg>
                </>
              )}
            </div>
          </div>
        );
      })}

      {/* Step one: how many were lost */}
      <p className="js-replaced absolute top-[88%] left-1/2 -translate-x-1/2 text-sm text-space-gray" style={only(0)} aria-hidden="true">
        2 replaced
      </p>
      {/* Step two: the ages under the stack */}
      <p className="js-ages absolute top-[88%] left-1/2 flex -translate-x-1/2 gap-5 text-sm whitespace-nowrap text-space-gray" style={only(1)} aria-hidden="true">
        {[...TILES].reverse().map((t) => (
          <span key={t.id}>{t.age}</span>
        ))}
      </p>
    </div>
  );
}
