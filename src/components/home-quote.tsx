"use client";

import { useSyncExternalStore } from "react";
import { currentVisit, subscribeVisit } from "@/lib/visit";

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

/** Seconds between letters. */
const STEP = 0.08;

const chosen = new Map<number, string>();

/** The next quote in the list each time the app is opened. */
function quoteFor(visit: number) {
  let quote = chosen.get(visit);
  if (!quote) {
    const next = (Number(localStorage.getItem("pg-quote") ?? -1) + 1) % QUOTES.length;
    localStorage.setItem("pg-quote", String(next));
    quote = QUOTES[next];
    chosen.set(visit, quote);
  }
  return quote;
}

/** A quote that writes itself, then stays and keeps waving gently. */
export function HomeQuote() {
  const visit = useSyncExternalStore(subscribeVisit, currentVisit, () => -1);
  // While the page is out of sight, keep showing the last quote.
  const quote = visit >= 0 ? quoteFor(visit) : (Array.from(chosen.values()).pop() ?? "");
  let index = 0;

  return (
    <div className="flex min-h-16 w-full max-w-xs items-center justify-center px-2 text-center lg:min-h-40">
      {quote && (
        <p key={quote} className="font-hand text-xl leading-7 lg:text-3xl lg:leading-10">
          <span className="sr-only">{quote}</span>
          <span aria-hidden>
            {quote.split(" ").map((word, w) => (
              <span key={w}>
                <span className="inline-block">
                  {Array.from(word, (char) => {
                    const i = index++;
                    return (
                      <span key={i} className="quote-char" style={{ "--in": `${i * STEP}s` } as React.CSSProperties}>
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
