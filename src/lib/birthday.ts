export const BIRTHDAY_QUOTES = [
  "May your year be full of moments worth keeping.",
  "Another year, another album of beautiful memories.",
  "The best is still waiting to be photographed.",
  "Count your life by smiles, not by years.",
];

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
