"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_THEME_ID, THEMES, THEME_STORAGE_KEY, themeVars } from "@/lib/themes";
import { createClient } from "@/lib/supabase/client";

const ThemeContext = createContext<{ themeId: string; setTheme: (id: string) => void } | null>(null);

function apply(id: string) {
  const theme = THEMES.find((t) => t.id === id) ?? THEMES[0];
  for (const [key, value] of Object.entries(themeVars(theme))) {
    document.documentElement.style.setProperty(key, value);
  }
  localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  return theme.id;
}

/** Applies a theme instantly and remembers it for the signed-in person. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);

  useEffect(() => {
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        setThemeId(apply(localStorage.getItem(THEME_STORAGE_KEY) ?? DEFAULT_THEME_ID));
      } else if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        // Supabase calls must not run inside this callback itself.
        setTimeout(async () => {
          const { data: profile } = await supabase
            .from("profiles").select("theme").eq("id", session.user.id).maybeSingle();
          if (profile) setThemeId(apply(profile.theme));
        });
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const setTheme = useCallback((id: string) => {
    setThemeId(apply(id));
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        void supabase.from("profiles").update({ theme: id }).eq("id", data.session.user.id).then();
      }
    });
  }, []);

  return <ThemeContext value={{ themeId, setTheme }}>{children}</ThemeContext>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme needs ThemeProvider");
  return value;
}
