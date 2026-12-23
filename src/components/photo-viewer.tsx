"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PhotoCard } from "@/components/photo-card";
import type { Photo } from "@/lib/types";

export type Origin = { left: number; top: number; width: number; height: number };

/** Full-screen photo that grows out of the thumbnail that was tapped. */
export function PhotoViewer({
  photo,
  origin,
  onClose,
  onChanged,
  onPatch,
}: {
  photo: Photo;
  origin: Origin | null;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onPatch: (id: string, changes: Partial<Photo>) => void;
}) {
  const close = useRef<HTMLButtonElement>(null);
  const latestClose = useRef(onClose);
  useEffect(() => {
    latestClose.current = onClose;
  });

  // Where the thumbnail is, measured from the middle of the screen.
  const [from] = useState(() =>
    origin
      ? {
          x: origin.left + origin.width / 2 - window.innerWidth / 2,
          y: origin.top + origin.height / 2 - window.innerHeight / 2,
          scale: origin.width / Math.min(window.innerWidth, 768),
          opacity: 0.4,
        }
      : { opacity: 0 },
  );

  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // A popup on top of the viewer handles its own Escape.
      if (e.key === "Escape" && document.querySelectorAll('[role="dialog"]').length === 1) latestClose.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Photo"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/90 p-2"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        className="h-[86dvh] w-full max-w-3xl"
        initial={from}
        animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
        exit={from}
        transition={{ type: "tween", ease: [0.2, 0.8, 0.2, 1], duration: 0.4 }}
      >
        <PhotoCard photo={photo} onChanged={onChanged} onPatch={onPatch} />
      </motion.div>
      <button ref={close} type="button" onClick={onClose} className="icon-btn absolute top-2 left-2" aria-label="Close photo">✕</button>
    </motion.div>,
    document.body,
  );
}
