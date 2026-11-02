"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion";
import { ShotView } from "@/components/hero/mac-screen";
import type { Feature } from "@/components/scatter/scatter-data";

const SPRING = { type: "spring", stiffness: 300, damping: 30 } as const;

// The paper screenshot with its highlighter note. Pure visual, no motion.
export function FeatureFace({ feature, index }: { feature: Feature; index: number }) {
  return (
    <div className="relative">
      <div className="bg-paper p-[3.5%] shadow-[0_1px_2px_rgb(36_38_42/0.2),0_14px_28px_-12px_rgb(36_38_42/0.4)]">
        <div className="overflow-hidden" style={{ aspectRatio: feature.aspect }}>
          <ShotView kind={feature.kind} crop />
        </div>
      </div>
      <div
        className={`absolute -bottom-6 w-[min(12.5rem,78%)] bg-highlighter px-3.5 pt-3 pb-3.5 shadow-[0_1px_1px_rgb(36_38_42/0.12),0_10px_18px_-10px_rgb(36_38_42/0.5)] ${index % 2 ? "-left-4" : "-right-4"}`}
        style={{ rotate: `${index % 2 ? -3 : 3}deg` }}
      >
        <h3 className="font-wide text-[15px] leading-tight text-ink">{feature.title}</h3>
        <p className="mt-1 text-[13px] leading-snug text-ink">{feature.body}</p>
      </div>
    </div>
  );
}

/*
  Inner layer of a scattered card. GSAP moves the outer wrapper along the scroll
  path; this layer only handles hover (straighten, lift) and drag. When the cards
  sweep back, any drag offset springs home so the stack lines up.
*/
export function FeatureCardInner({
  feature,
  index,
  interactive,
  onFront,
}: {
  feature: Feature;
  index: number;
  interactive: boolean;
  onFront: () => void;
}) {
  const reduced = useReducedMotionSafe();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (interactive) return;
    animate(x, 0, SPRING);
    animate(y, 0, SPRING);
  }, [interactive, x, y]);

  const lifted = interactive && hover && !reduced;

  return (
    <motion.div
      className={interactive ? "cursor-grab active:cursor-grabbing" : undefined}
      style={{ x, y }}
      drag={interactive}
      dragMomentum={false}
      onPointerDown={interactive ? onFront : undefined}
      onHoverStart={() => {
        setHover(true);
        if (interactive) onFront();
      }}
      onHoverEnd={() => setHover(false)}
      animate={{ rotate: lifted ? -feature.r : 0, scale: lifted ? 1.05 : 1 }}
      whileDrag={{ scale: 1.06 }}
      transition={SPRING}
    >
      <FeatureFace feature={feature} index={index} />
    </motion.div>
  );
}
