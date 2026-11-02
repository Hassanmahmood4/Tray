"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "framer-motion";

const noopSubscribe = () => () => {};

/*
  The server cannot know the visitor's motion preference, so the first client
  render must match the server (motion on). The real value applies right after
  hydration, avoiding hydration mismatches in animated props.
*/
export function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const prefersReduced = useReducedMotion();
  return hydrated && !!prefersReduced;
}
