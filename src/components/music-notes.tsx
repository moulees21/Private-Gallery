const NOTES = [
  { char: "♪", left: "8%", size: "1.4rem", time: 17, delay: 0 },
  { char: "♫", left: "24%", size: "1.1rem", time: 21, delay: -9 },
  { char: "♩", left: "43%", size: "1rem", time: 19, delay: -14 },
  { char: "♪", left: "61%", size: "1.3rem", time: 23, delay: -5 },
  { char: "♬", left: "76%", size: "1.1rem", time: 18, delay: -12 },
  { char: "♪", left: "91%", size: "0.95rem", time: 22, delay: -17 },
];

/** A few soft notes drifting up from the bottom, behind everything you can tap. */
export function MusicNotes() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-1 h-56 overflow-hidden">
      {NOTES.map((n, i) => (
        <span key={i} className="music-note" style={{ left: n.left, fontSize: n.size, animationDuration: `${n.time}s`, animationDelay: `${n.delay}s` }}>
          {n.char}
        </span>
      ))}
    </div>
  );
}
