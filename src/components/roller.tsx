"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import { PhotoCard } from "@/components/photo-card";
import type { Photo } from "@/lib/types";

/** Iron-roller scrolling: photos curve away above and below the centre. */
export function Roller({
  photos,
  onChanged,
  onFavourite,
}: {
  photos: Photo[];
  onChanged: () => Promise<void>;
  onFavourite: (id: string, value: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  // Written straight to the DOM so scrolling never re-renders React.
  const curve = useCallback(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const middle = el.scrollTop + el.clientHeight / 2;
    for (const item of el.children as HTMLCollectionOf<HTMLElement>) {
      const raw = (item.offsetTop + item.offsetHeight / 2 - middle) / el.clientHeight;
      const d = Math.max(-1, Math.min(1, raw));
      item.style.transform = `rotateX(${d * -38}deg) scale(${1 - Math.abs(d) * 0.14})`;
      item.style.opacity = String(1 - Math.abs(d) * 0.55);
    }
  }, []);

  useEffect(() => {
    curve();
    window.addEventListener("resize", curve);
    return () => {
      window.removeEventListener("resize", curve);
      cancelAnimationFrame(frame.current);
    };
  }, [curve, photos]);

  return (
    <div
      ref={box}
      tabIndex={0}
      aria-label="Photos, scroll to roll through them"
      className="roller relative w-full px-4 py-[6dvh]"
      onScroll={() => {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(curve);
      }}
    >
      {photos.map((photo, i) => (
        <div key={photo.id} className="roller-item mx-auto mb-4 h-[78%] max-w-lg">
          <motion.div
            className="h-full"
            initial={i < 5 ? { y: -600, rotate: i % 2 ? 9 : -9, opacity: 0 } : false}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 120, damping: 16, delay: i < 5 ? i * 0.14 : 0 }}
          >
            <PhotoCard photo={photo} onChanged={onChanged} onFavourite={onFavourite} />
          </motion.div>
        </div>
      ))}
    </div>
  );
}
