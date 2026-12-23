import "../../public/wishes.js";

declare global {
  var pgBirthday: { wishes: string[]; pick: (userId: string, year: number) => string };
}

export const birthdayWish = (userId: string, year: number) => globalThis.pgBirthday.pick(userId, year);

/** Lets the service worker, which has no login, know whose wish to show on this device. */
export async function rememberForNotifications(userId: string) {
  if (!("caches" in window)) return;
  const cache = await caches.open("pg-user");
  await cache.put("/pg-user-id", new Response(userId));
}

/** True when today matches the month and day. Feb 29 birthdays celebrate on Feb 28 in other years. */
export function isBirthday(birthday: string | null, now = new Date()) {
  if (!birthday) return false;
  const [, month, day] = birthday.split("-").map(Number);
  const m = now.getMonth() + 1;
  const d = now.getDate();
  if (month === m && day === d) return true;
  const leap = new Date(now.getFullYear(), 1, 29).getMonth() === 1;
  return !leap && month === 2 && day === 29 && m === 2 && d === 28;
}
