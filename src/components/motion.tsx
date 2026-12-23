"use client";

import { MotionConfig } from "framer-motion";

/** Makes every Framer Motion animation respect the reduced-motion setting. */
export function Motion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
