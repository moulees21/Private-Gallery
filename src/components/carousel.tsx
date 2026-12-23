"use client";

import { motion } from "framer-motion";
import { useRef, useState } from "react";
import type { Folder } from "@/lib/types";
import { isProtected } from "@/lib/types";

/** Circular folder carousel. The last item is always "New folder". */
export function Carousel({
  folders,
  onOpen,
  onAdd,
}: {
  folders: Folder[];
  onOpen: (folder: Folder) => void;
  onAdd: () => void;
}) {
  const count = folders.length + 1;
  const [index, setIndex] = useState(0);
  const panned = useRef(false);
  const active = index % count;
  const step = (by: number) => setIndex((i) => (((i + by) % count) + count) % count);
  const nameOf = (i: number) => folders[i]?.name ?? "New folder";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Folders"
      className="w-full"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
    >
      <motion.div
        className="relative h-80 touch-pan-y select-none"
        onPointerDown={() => (panned.current = false)}
        onPanStart={() => (panned.current = true)}
        onPanEnd={(_e, info) => {
          if (Math.abs(info.offset.x) > 40) step(info.offset.x < 0 ? 1 : -1);
        }}
      >
        {Array.from({ length: count }, (_, i) => {
          let offset = (i - active + count) % count;
          if (offset > count / 2) offset -= count;
          const distance = Math.abs(offset);
          const centre = offset === 0;
          const folder = folders[i];
          return (
            <motion.div
              key={folder?.id ?? "add"}
              className="absolute top-1/2 left-1/2 -mt-32 -ml-28 h-64 w-56"
              initial={false}
              animate={{
                x: offset * 170,
                scale: centre ? 1 : distance === 1 ? 0.72 : 0.5,
                opacity: centre ? 1 : distance === 1 ? 0.5 : 0,
              }}
              transition={{ type: "spring", stiffness: 240, damping: 28 }}
              style={{ zIndex: 10 - distance, pointerEvents: distance > 1 ? "none" : "auto" }}
            >
              <div className={centre ? "sparks relative h-full w-full" : "relative h-full w-full"}>
                {centre &&
                  Array.from({ length: 10 }, (_, s) => (
                    <span key={s} aria-hidden className="spark" style={{ "--a": `${s * 36}deg`, animationDelay: `${(s % 5) * 0.17}s` } as React.CSSProperties}>✦</span>
                  ))}
                <button
                  type="button"
                  tabIndex={centre ? 0 : -1}
                  aria-hidden={distance > 1}
                  aria-label={centre ? (folder ? `Open ${folder.name}` : "Create a new folder") : `Show ${nameOf(i)}`}
                  onClick={() => {
                    if (panned.current) return;
                    if (!centre) setIndex(i);
                    else if (folder) onOpen(folder);
                    else onAdd();
                  }}
                  className={`folder-card relative flex h-full w-full cursor-pointer flex-col items-center justify-center gap-4 p-4 ${folder ? "" : "border-2 border-dashed border-accent"}`}
                >
                  <span className="text-7xl">{folder ? folder.emoji : "➕"}</span>
                  <span className="max-w-full text-lg font-semibold break-words">{nameOf(i)}</span>
                  {folder && isProtected(folder) && <span className="absolute top-4 right-4" aria-label="Password protected">🔒</span>}
                </button>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <div className="mt-4 flex items-center justify-center gap-4">
        <button type="button" className="icon-btn" aria-label="Previous folder" onClick={() => step(-1)}>‹</button>
        <div className="flex flex-wrap justify-center">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" aria-label={`Show ${nameOf(i)}`} aria-current={i === active} onClick={() => setIndex(i)} className="cursor-pointer p-1.5">
              <span className={`block h-2 rounded-full transition-all ${i === active ? "w-5 bg-accent" : "w-2 bg-ink/35"}`} />
            </button>
          ))}
        </div>
        <button type="button" className="icon-btn" aria-label="Next folder" onClick={() => step(1)}>›</button>
      </div>
    </section>
  );
}
