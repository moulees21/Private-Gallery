"use client";

import { useEffect, useState } from "react";
import { useGallery } from "@/components/providers/gallery";
import { birthdayWish, isBirthday } from "@/lib/birthday";

const COLORS = ["#F472B6", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA"];

/** Full-screen greeting with confetti, once on the birthday, even if the push was missed. */
export function BirthdayGreeting() {
  const { profile, userId } = useGallery();
  const [show, setShow] = useState(false);
  const year = new Date().getFullYear();
  const key = `pg-birthday-${userId}-${year}`;

  useEffect(() => {
    // localStorage only exists in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isBirthday(profile.birthday) && !localStorage.getItem(key)) setShow(true);
  }, [profile.birthday, key]);

  if (!show) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Happy birthday" className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background/95 p-6">
      {Array.from({ length: 60 }, (_, i) => (
        <span key={i} aria-hidden className="confetti" style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `-${(i * 0.37) % 3.6}s` }} />
      ))}
      <div className="rise relative max-w-sm rounded-3xl bg-card p-8 text-center shadow-2xl">
        <p className="text-6xl">🎂</p>
        <h2 className="mt-4 text-2xl font-semibold">Happy birthday{profile.name ? `, ${profile.name}` : ""}!</h2>
        <p className="mt-3 leading-7">{birthdayWish(userId, year)}</p>
        <p className="mt-3 text-sm text-ink/75">Warm wishes from Mouleeswaran</p>
        <p className="mt-1 text-xs font-medium tracking-wide text-accent">Loom</p>
        <button type="button" autoFocus className="btn mt-6" onClick={() => { localStorage.setItem(key, "1"); setShow(false); }}>
          Thank you
        </button>
      </div>
    </div>
  );
}
