"use client";

import { useState, useSyncExternalStore } from "react";

const QUOTES = [
  "The little moments were the big ones all along.",
  "What we love quietly stays with us the longest.",
  "Some days are so gentle they deserve to be kept.",
  "A photograph is a hug you can return to.",
  "You were happy here. Let that stay true.",
  "Time moves on, but it leaves you the good parts.",
  "Home is wherever your favourite faces are.",
  "One day this ordinary afternoon will feel like gold.",
  "Keep the laughter. Keep the light. Keep the people.",
  "Every memory you save is a letter to your future self.",
  "The best views are often the people beside you.",
  "Slow down. This is one you will want to remember.",
];

// Chosen once per visit, then the next one on the following visit.
let chosen: string | null = null;
let finished = false;
function quoteForThisVisit() {
  if (chosen === null) {
    const next = Number(localStorage.getItem("pg-quote") ?? -1) + 1;
    localStorage.setItem("pg-quote", String(next % QUOTES.length));
    chosen = QUOTES[next % QUOTES.length];
  }
  return chosen;
}

const noChange = () => () => {};

/** A quote that writes itself in a small wave, rests, and fades the same way. */
export function HomeQuote() {
  const quote = useSyncExternalStore(noChange, quoteForThisVisit, () => "");
  const [done, setDone] = useState(finished);
  const step = 0.07;
  const written = quote.length * step + 0.7;
  let index = 0;

  return (
    <div className="flex min-h-16 w-full max-w-xs items-center justify-center text-center lg:min-h-40">
      {!done && quote && (
        <p className="font-hand text-xl leading-7 lg:text-3xl lg:leading-10">
          <span className="sr-only">{quote}</span>
          <span aria-hidden>
            {quote.split(" ").map((word, w) => (
              <span key={w}>
                <span className="inline-block">
                  {Array.from(word, (char) => {
                    const i = index++;
                    const last = i === quote.replaceAll(" ", "").length - 1;
                    return (
                      <span
                        key={i}
                        className="quote-char"
                        style={{ "--in": `${i * step}s`, "--out": `${written + 3 + i * 0.03}s` } as React.CSSProperties}
                        onAnimationEnd={
                          last
                            ? (e) => {
                                if (e.animationName !== "quote-out") return;
                                finished = true;
                                setDone(true);
                              }
                            : undefined
                        }
                      >
                        {char}
                      </span>
                    );
                  })}
                </span>{" "}
              </span>
            ))}
          </span>
        </p>
      )}
    </div>
  );
}
