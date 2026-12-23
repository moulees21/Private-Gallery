/**
 * Tracks "opening the app": the first load, and coming back after a while away
 * (an installed app usually resumes without reloading). A visit is only ready
 * once the intro has finished and the page is actually on screen.
 */
const AWAY_MS = 20_000;

let visit = 0;
let introDone = false;
let hiddenAt: number | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") hiddenAt = Date.now();
    else {
      if (hiddenAt !== null && Date.now() - hiddenAt >= AWAY_MS) visit += 1;
      hiddenAt = null;
    }
    emit();
  });
}

export function markIntroDone() {
  introDone = true;
  emit();
}

export const subscribeVisit = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The visit number, or -1 while nobody can see the page yet. */
export const currentVisit = () => (introDone && document.visibilityState === "visible" ? visit : -1);
