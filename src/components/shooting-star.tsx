"use client";

import { useEffect, useRef, useState } from "react";

const MESSAGES = ["Make a memory ✨", "Wish on it, then make a memory", "Go make a memory today"];

/**
 * Now and then a star streaks behind the folders. Because it is behind them,
 * taps are checked against its position instead of clicking the star itself.
 */
export function ShootingStar() {
  const [star, setStar] = useState<{ id: number; top: number } | null>(null);
  const [burst, setBurst] = useState<{ x: number; y: number; message: string } | null>(null);
  const head = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let next: ReturnType<typeof setTimeout>;
    let clear: ReturnType<typeof setTimeout>;
    const schedule = (wait: number) => {
      next = setTimeout(() => {
        if (document.visibilityState === "visible") setStar({ id: Date.now(), top: 8 + Math.random() * 30 });
        schedule(9000 + Math.random() * 12000);
      }, wait);
    };
    const onTap = (e: PointerEvent) => {
      // Folder and menu taps keep their normal meaning.
      if ((e.target as HTMLElement).closest("button, a, input, textarea, [role=dialog]")) return;
      const box = head.current?.getBoundingClientRect();
      if (!box || Math.hypot(e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2) > 45) return;
      setStar(null);
      setBurst({ x: e.clientX, y: e.clientY, message: MESSAGES[Math.floor(Math.random() * MESSAGES.length)] });
      clearTimeout(clear);
      clear = setTimeout(() => setBurst(null), 2500);
    };
    schedule(4000);
    window.addEventListener("pointerdown", onTap);
    return () => {
      window.removeEventListener("pointerdown", onTap);
      clearTimeout(next);
      clearTimeout(clear);
      setStar(null);
      setBurst(null);
    };
  }, []);

  return (
    <>
      {star && (
        <div aria-hidden key={star.id} className="shooting" style={{ top: `${star.top}%` }} onAnimationEnd={() => setStar(null)}>
          <span ref={head} className="shooting-head" />
        </div>
      )}
      {burst && (
        <>
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className="heart fixed z-40 text-base text-(--star)"
              style={{ left: burst.x, top: burst.y, "--x": `${Math.cos((i * Math.PI) / 6) * 70}px`, "--y": `${Math.sin((i * Math.PI) / 6) * 70}px` } as React.CSSProperties}
            >
              ✦
            </span>
          ))}
          <p role="status" className="rise pointer-events-none fixed inset-x-0 top-16 z-40 mx-auto w-fit rounded-full bg-card px-5 py-2 text-sm font-medium shadow-xl">
            {burst.message}
          </p>
        </>
      )}
    </>
  );
}
