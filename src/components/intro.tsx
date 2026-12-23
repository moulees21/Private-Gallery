"use client";

import { useEffect, useState } from "react";
import { Stars } from "@/components/background";
import { markIntroDone } from "@/lib/visit";

/** Twilight door animation. Plays once per browser session. */
export function Intro() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("pg-intro");
    sessionStorage.setItem("pg-intro", "1");
    const quick = seen && document.documentElement.classList.contains("intro-seen");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setDone(true), quick || still ? 0 : 4200);
    return () => clearTimeout(timer);
  }, []);

  // Home animations wait for this, so nothing plays behind the intro.
  useEffect(() => {
    if (done) markIntroDone();
  }, [done]);

  if (done) return null;

  return (
    <div className="intro">
      <div aria-hidden className="absolute inset-0 overflow-hidden"><Stars count={60} /></div>
      <svg viewBox="0 0 320 420" preserveAspectRatio="xMidYMid meet" className="relative h-full w-full" aria-hidden>
        {[[0, 70, 0], [1, 110, -2.5], [2, 55, -4.8]].map(([k, y, delay]) => (
          <g key={k} transform={`translate(0 ${y})`}>
            <path className="bird" style={{ animationDelay: `${delay}s` }} d="M0 0 q6 -7 12 0 q6 -7 12 0" fill="none" stroke="#e0e7ff" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        ))}
        <ellipse cx="160" cy="342" rx="105" ry="9" fill="#a5b4fc" opacity="0.25" />
        {/* doorway light, frame and door */}
        <rect x="112" y="168" width="96" height="174" rx="46" fill="#c7d2fe" opacity="0.25" />
        <rect x="122" y="178" width="76" height="164" rx="36" fill="#e0e7ff" />
        <rect className="door-leaf" x="122" y="178" width="76" height="164" rx="30" fill="#6d5bd0" />
        <circle className="lock-glow" cx="186" cy="264" r="16" fill="#fff" />
        <circle cx="186" cy="264" r="3.5" fill="#fff" />
        {/* the small person */}
        <g transform="translate(128 274)">
          <g className="person" fill="#1e1b4b">
            <circle className="head" cx="12" cy="10" r="10" />
            <path d="M2 30 q10 -14 20 0 l3 24 h-8 l-1 14 h-4 l-1 -12 -1 12 h-4 l-1 -14 h-6z" />
          </g>
        </g>
      </svg>
      <button type="button" onClick={() => setDone(true)} className="absolute right-4 bottom-6 min-h-11 cursor-pointer rounded-full bg-white/15 px-5 font-medium text-white">
        Skip
      </button>
    </div>
  );
}
