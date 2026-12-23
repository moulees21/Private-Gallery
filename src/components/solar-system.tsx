/** Sizes are percentages of the whole system, so it scales with its box. */
const PLANETS = [
  { orbit: 34, size: 6, color: "#fca5a5", time: 14, start: 20 },
  { orbit: 52, size: 8, color: "#93c5fd", time: 24, start: 150 },
  { orbit: 72, size: 7, color: "#86efac", time: 38, start: 260 },
  { orbit: 94, size: 10, color: "#d8b4fe", time: 60, start: 75 },
];

/** A calm little solar system. Only rotations animate, which is cheap on phones. */
export function SolarSystem() {
  return (
    <div aria-hidden className="pointer-events-none relative size-32 lg:size-64">
      <span className="sun" />
      {PLANETS.map((p) => (
        <div
          key={p.orbit}
          className="orbit"
          style={{ width: `${p.orbit}%`, height: `${p.orbit}%`, "--start": `${p.start}deg`, animationDuration: `${p.time}s` } as React.CSSProperties}
        >
          <span
            className="planet"
            style={{ width: `${(p.size / p.orbit) * 100}%`, height: `${(p.size / p.orbit) * 100}%`, background: p.color }}
          />
        </div>
      ))}
    </div>
  );
}
