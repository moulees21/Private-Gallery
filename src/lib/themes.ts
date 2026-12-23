/** Themes are plain data. Add an object here and it shows up in the theme panel. */
export type Theme = {
  id: string;
  name: string;
  scheme: "dark" | "light";
  background: string;
  card: string;
  accent: string;
  onAccent: string;
  ink: string;
  glows: [string, string, string];
  star: string;
  /** Corner rounding of folder cards. */
  folderRadius: string;
  /** Seconds for one background drift. Bigger is calmer. */
  drift: number;
};

export const THEMES: Theme[] = [
  { id: "midnight-calm", name: "Midnight Calm", scheme: "dark", background: "#0F172A", card: "#1E293B", accent: "#818CF8", onAccent: "#0F172A", ink: "#F1F5F9", glows: ["#3730A3", "#7C3AED", "#0F766E"], star: "#FFFFFF", folderRadius: "2rem", drift: 34 },
  { id: "soft-pastel", name: "Soft Pastel", scheme: "light", background: "#FFF7F0", card: "#FBD5D5", accent: "#A78BFA", onAccent: "#2E1033", ink: "#4A1D4F", glows: ["#FBCFE8", "#C4B5FD", "#FDE68A"], star: "#A78BFA", folderRadius: "2.75rem", drift: 40 },
  { id: "forest-mist", name: "Forest Mist", scheme: "dark", background: "#14211C", card: "#2F4A3F", accent: "#E3B85C", onAccent: "#14211C", ink: "#F6F0DC", glows: ["#2F6B4F", "#7A8F3C", "#1F6F6B"], star: "#F6F0DC", folderRadius: "1.5rem", drift: 46 },
  { id: "sunset-glow", name: "Sunset Glow", scheme: "dark", background: "#1F1530", card: "#3A2548", accent: "#FF8A5B", onAccent: "#1F1530", ink: "#FFE4D2", glows: ["#B8336A", "#FF8A5B", "#6D28D9"], star: "#FFE4D2", folderRadius: "2rem", drift: 30 },
  { id: "aurora", name: "Aurora", scheme: "dark", background: "#081620", card: "#12303D", accent: "#2DD4BF", onAccent: "#042F2E", ink: "#E6FFFB", glows: ["#0D9488", "#7C3AED", "#22D3EE"], star: "#CCFBF1", folderRadius: "2.25rem", drift: 22 },
  { id: "starry-space", name: "Starry Space", scheme: "dark", background: "#050714", card: "#111633", accent: "#39FF88", onAccent: "#03150B", ink: "#EAFBF1", glows: ["#1D2A6B", "#0B6B45", "#2A1A5E"], star: "#FFFFFF", folderRadius: "1.25rem", drift: 38 },
  { id: "rose-quartz", name: "Rose Quartz", scheme: "dark", background: "#241521", card: "#432A3D", accent: "#F9A8D4", onAccent: "#3B0A2A", ink: "#FDF2F8", glows: ["#9D174D", "#C084FC", "#FB7185"], star: "#FCE7F3", folderRadius: "2.75rem", drift: 36 },
  { id: "ocean-deep", name: "Ocean Deep", scheme: "dark", background: "#061A2E", card: "#0F2F4F", accent: "#38BDF8", onAccent: "#04121F", ink: "#E0F2FE", glows: ["#1D4ED8", "#0E7490", "#312E81"], star: "#E0F2FE", folderRadius: "1.75rem", drift: 44 },
  { id: "golden-hour", name: "Golden Hour", scheme: "light", background: "#FFF8E7", card: "#FCE7B2", accent: "#B45309", onAccent: "#FFFBEB", ink: "#422006", glows: ["#FCD34D", "#FDBA74", "#FCA5A5"], star: "#D97706", folderRadius: "2rem", drift: 32 },
];

export const DEFAULT_THEME_ID = "midnight-calm";
export const THEME_STORAGE_KEY = "pg-theme";

export function themeVars(theme: Theme): Record<string, string> {
  return {
    "--background": theme.background,
    "--card": theme.card,
    "--accent": theme.accent,
    "--on-accent": theme.onAccent,
    "--ink": theme.ink,
    "--glow1": theme.glows[0],
    "--glow2": theme.glows[1],
    "--glow3": theme.glows[2],
    "--star": theme.star,
    "--folder-radius": theme.folderRadius,
    "--drift": `${theme.drift}s`,
    "color-scheme": theme.scheme,
  };
}

/**
 * Runs before first paint: restores the saved theme and hides the intro
 * if it already played in this session.
 */
export const BOOT_SCRIPT = `(function(){try{
var d=document.documentElement,m=${JSON.stringify(Object.fromEntries(THEMES.map((t) => [t.id, themeVars(t)])))};
var v=m[localStorage.getItem("${THEME_STORAGE_KEY}")];
if(v)for(var k in v)d.style.setProperty(k,v[k]);
if(sessionStorage.getItem("pg-intro"))d.classList.add("intro-seen");
}catch(e){}})();`;
