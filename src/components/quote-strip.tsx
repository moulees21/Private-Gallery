"use client";

import { useState } from "react";

const QUOTES = [
  "Add memories, create memories",
  "Small moments, kept forever",
  "Today is tomorrow's favourite memory",
  "Collect moments, not things",
  "Every photo holds a little story",
];

/** A wavy message that travels to the theme button, fades, and starts again. */
export function QuoteStrip() {
  const [index, setIndex] = useState(0);
  const quote = QUOTES[index];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-10 h-9 overflow-hidden">
      <p
        key={index}
        className="strip-run w-max pt-2 text-sm font-medium"
        style={{ "--strip-end": "calc(100vw - 100% - 4.5rem)" } as React.CSSProperties}
        onAnimationEnd={(e) => e.target === e.currentTarget && setIndex((i) => (i + 1) % QUOTES.length)}
      >
        <span className="sr-only">{quote}</span>
        {Array.from(quote, (char, i) => (
          <span key={i} aria-hidden style={{ animationDelay: `${i * 0.07}s` }}>{char}</span>
        ))}
      </p>
    </div>
  );
}
