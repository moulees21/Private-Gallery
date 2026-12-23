"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { Modal } from "@/components/modal";
import { useGallery } from "@/components/providers/gallery";
import { deletePhoto, movePhoto } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";
import type { Photo } from "@/lib/types";

type Panel = "note" | "move" | "delete" | null;

/** A polaroid with double-tap hearts, favourite, private note, move and delete. */
export function PhotoCard({
  photo,
  onChanged,
  onFavourite,
}: {
  photo: Photo;
  onChanged: () => Promise<void>;
  onFavourite: (id: string, value: boolean) => void;
}) {
  const { userId, folders } = useGallery();
  const [panel, setPanel] = useState<Panel>(null);
  const [favourite, setFavourite] = useState(photo.is_favourite);
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lastTap = useRef({ time: 0, x: 0, y: 0 });
  const hasNote = Boolean(photo.notes?.text);
  const date = new Date(photo.created_at).toLocaleDateString(undefined, { dateStyle: "medium" });

  // Never leave a note open when the page is hidden.
  useLayoutEffect(() => () => setPanel(null), []);

  async function saveFavourite(value: boolean) {
    setFavourite(value);
    const { error } = await createClient().from("photos").update({ is_favourite: value }).eq("id", photo.id);
    if (error) setFavourite(!value);
    else onFavourite(photo.id, value);
  }

  function onTap(e: React.PointerEvent<HTMLDivElement>) {
    const last = lastTap.current;
    const double = e.timeStamp - last.time < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30;
    lastTap.current = { time: double ? 0 : e.timeStamp, x: e.clientX, y: e.clientY };
    if (!double) return;
    const box = e.currentTarget.getBoundingClientRect();
    const id = e.timeStamp;
    setHearts((h) => [...h, { id, x: e.clientX - box.left, y: e.clientY - box.top }]);
    setTimeout(() => setHearts((h) => h.filter((b) => b.id !== id)), 900);
    void saveFavourite(true);
  }

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
      setPanel(null);
      await onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
    setBusy(false);
  }

  function saveNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = String(form.get("text")).trim();
    const note_date = String(form.get("date")) || null;
    void run(async () => {
      const table = createClient().from("notes");
      const { error } = text
        ? await table.upsert({ photo_id: photo.id, user_id: userId, text, note_date }, { onConflict: "photo_id" })
        : await table.delete().eq("photo_id", photo.id);
      if (error) throw new Error("Could not save the note.");
    });
  }

  return (
    <figure className="relative flex h-full w-full flex-col rounded-2xl bg-white p-2.5 pb-0 text-slate-900 shadow-2xl">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg bg-slate-200 select-none" onPointerUp={onTap}>
        {/* eslint-disable-next-line @next/next/no-img-element -- private signed URLs must not go through the image optimizer */}
        <img src={photo.url} alt={`Photo from ${date}`} loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
        {hearts.map((burst) =>
          Array.from({ length: 8 }, (_, i) => (
            <span
              key={`${burst.id}-${i}`}
              aria-hidden
              className="heart"
              style={{ left: burst.x, top: burst.y, "--x": `${Math.cos((i * Math.PI) / 4) * 60}px`, "--y": `${Math.sin((i * Math.PI) / 4) * 60 - 40}px` } as React.CSSProperties}
            >
              ❤️
            </span>
          )),
        )}
        {hasNote && (
          <button type="button" onClick={() => setPanel("note")} onPointerUp={(e) => e.stopPropagation()} aria-label="Read the note on this photo" className="absolute top-0 right-3 cursor-pointer text-3xl drop-shadow">
            🔖
          </button>
        )}
      </div>
      <figcaption className="flex items-center justify-between text-sm">
        <span className="pl-1 text-slate-600">{date}</span>
        <span className="flex">
          {[
            [favourite ? "❤️" : "🤍", favourite ? "Remove from favourites" : "Add to favourites", () => void saveFavourite(!favourite)],
            ["📝", hasNote ? "Read note" : "Add note", () => setPanel("note")],
            ["📂", "Move to another folder", () => setPanel("move")],
            ["🗑️", "Delete photo", () => setPanel("delete")],
          ].map(([icon, label, action]) => (
            <button key={label as string} type="button" aria-label={label as string} title={label as string} onClick={action as () => void} className="size-11 cursor-pointer text-lg">
              {icon as string}
            </button>
          ))}
        </span>
      </figcaption>

      <AnimatePresence>
        {panel === "note" && (
          <motion.aside
            aria-label="Private note"
            initial={{ x: "105%" }}
            animate={{ x: 0 }}
            exit={{ x: "105%" }}
            transition={{ type: "tween", duration: 0.25 }}
            className="absolute inset-y-0 right-0 z-10 w-[85%] overflow-y-auto rounded-2xl bg-card p-4 text-ink shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Private note</h3>
              <button type="button" className="icon-btn" aria-label="Close note" onClick={() => setPanel(null)}>✕</button>
            </div>
            <form onSubmit={saveNote} className="space-y-3">
              <label className="label">Date
                <input className="field" type="date" name="date" defaultValue={photo.notes?.note_date ?? ""} />
              </label>
              <label className="label">What happened
                <textarea className="field min-h-32 py-2" name="text" maxLength={2000} defaultValue={photo.notes?.text ?? ""} />
              </label>
              <p role="status" className="text-sm">{error}</p>
              <button className="btn w-full" disabled={busy}>Save note</button>
              <p className="text-xs text-ink/70">Save with an empty box to remove the note.</p>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>

      {panel === "move" && (
        <Modal title="Move photo to" onClose={() => setPanel(null)}>
          <p role="status" className="text-sm">{error}</p>
          <div className="space-y-2">
            {folders.filter((f) => f.id !== photo.folder_id).map((f) => (
              <button key={f.id} type="button" disabled={busy} className="btn-ghost w-full gap-2" onClick={() => run(() => movePhoto(photo, f.id))}>
                <span>{f.emoji}</span> {f.name}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {panel === "delete" && (
        <Modal title="Delete photo?" onClose={() => setPanel(null)}>
          <p className="mb-4 text-sm">The photo and its note are removed for good.</p>
          <p role="status" className="text-sm">{error}</p>
          <button type="button" className="btn w-full" disabled={busy} onClick={() => run(() => deletePhoto(photo))}>Delete</button>
        </Modal>
      )}
    </figure>
  );
}
