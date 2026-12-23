/** Seeded so the server and browser draw the same sky. */
function points(count: number, seed: number) {
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => ({ x: random() * 100, y: random() * 100, r: random() }));
}

export function Stars({ count = 45 }: { count?: number }) {
  return points(count, 7).map((p, i) => (
    <span
      key={i}
      className="star"
      style={{
        left: `${p.x.toFixed(2)}%`,
        top: `${p.y.toFixed(2)}%`,
        width: p.r > 0.8 ? 3 : 2,
        height: p.r > 0.8 ? 3 : 2,
        animationDelay: `${(p.r * 4).toFixed(2)}s`,
      }}
    />
  ));
}

const GLOWS = [
  { c: "var(--glow1)", size: "95vmax", left: "-30vmax", top: "-35vmax", delay: "0s" },
  { c: "var(--glow2)", size: "80vmax", left: "35%", top: "5%", delay: "-12s" },
  { c: "var(--glow3)", size: "70vmax", left: "-10%", top: "50%", delay: "-22s" },
];

/** Soft smoky glows, stars and floating circles. Only transforms animate, so phones stay smooth. */
export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {GLOWS.map((g, i) => (
        <div
          key={i}
          className="glow"
          style={{ "--c": g.c, width: g.size, height: g.size, left: g.left, top: g.top, animationDelay: g.delay } as React.CSSProperties}
        />
      ))}
      <Stars />
      {points(4, 99).map((p, i) => (
        <span
          key={i}
          className="orb"
          style={{ left: `${p.x.toFixed(2)}%`, top: `${p.y.toFixed(2)}%`, width: 30 + i * 18, height: 30 + i * 18, animationDelay: `-${i * 5}s` }}
        />
      ))}
    </div>
  );
}
