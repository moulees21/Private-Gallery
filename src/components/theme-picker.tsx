"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { useTheme } from "@/components/providers/theme";
import { THEMES } from "@/lib/themes";

/** Palette button at the bottom right with a preview card for every theme. */
export function ThemePicker() {
  const [open, setOpen] = useState(false);
  const { themeId, setTheme } = useTheme();

  return (
    <>
      <div className="group fixed right-3 bottom-3 z-30">
        <span role="tooltip" className="pointer-events-none absolute right-14 bottom-2.5 hidden rounded-full bg-card px-3 py-1 text-sm shadow group-hover:block">
          Themes
        </span>
        <button type="button" aria-label="Themes" onClick={() => setOpen(true)} className="icon-btn text-2xl opacity-85 shadow-lg group-hover:scale-105 group-hover:opacity-100">
          🎨
        </button>
      </div>
      {open && (
        <Modal title="Themes" onClose={() => setOpen(false)}>
          <div className="grid grid-cols-2 gap-3">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={t.id === themeId}
                onClick={() => setTheme(t.id)}
                className="cursor-pointer overflow-hidden rounded-2xl border-2 p-3 text-left"
                style={{
                  background: `radial-gradient(circle at 15% 15%, ${t.glows[0]}, transparent 60%), radial-gradient(circle at 90% 30%, ${t.glows[1]}99, transparent 55%), radial-gradient(circle at 50% 110%, ${t.glows[2]}, transparent 60%), ${t.background}`,
                  borderColor: t.id === themeId ? t.accent : "transparent",
                  color: t.ink,
                }}
              >
                <span className="mx-auto block w-3/4 p-3 text-center text-xl shadow-lg" style={{ background: t.card, borderRadius: t.folderRadius }}>
                  📷
                  <span className="mx-auto mt-2 block h-1.5 w-10 rounded-full" style={{ background: t.accent }} />
                </span>
                <span className="mt-2 block text-sm font-semibold">{t.id === themeId ? "✓ " : ""}{t.name}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
