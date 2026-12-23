"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Modal } from "@/components/modal";
import { useGallery } from "@/components/providers/gallery";
import { PaperBall, PaperNote } from "@/components/paper-note";
import { movePhoto, setTrashed } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";
import type { Photo } from "@/lib/types";

type Panel = "note" | "move" | "delete" | null;

/** A polaroid with double-tap hearts, favourite, private note, move and delete. */
export function PhotoCard({
  photo,
  onChanged,
  onPatch,
}: {
  photo: Photo;
  onChanged: () => Promise<void>;
  onPatch: (id: string, changes: Partial<Photo>) => void;
}) {
  const { folders } = useGallery();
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
    else onPatch(photo.id, { is_favourite: value });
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
          <button type="button" onClick={() => setPanel("note")} onPointerUp={(e) => e.stopPropagation()} aria-label="Read the note on this photo" className="ball-settle absolute top-1 right-1 flex size-12 cursor-pointer items-center justify-center">
            <PaperBall className="size-10" />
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
            ["🗑️", "Move to Trash", () => setPanel("delete")],
          ].map(([icon, label, action]) => (
            <button key={label as string} type="button" aria-label={label as string} title={label as string} onClick={action as () => void} className="size-11 cursor-pointer text-lg">
              {icon as string}
            </button>
          ))}
        </span>
      </figcaption>

      {panel === "note" && (
        <PaperNote
          photo={photo}
          onSaved={(note) => onPatch(photo.id, { notes: note })}
          onClose={() => setPanel(null)}
        />
      )}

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
        <Modal title="Move to Trash?" onClose={() => setPanel(null)}>
          <p className="mb-4 text-sm">You can restore the photo and its note from Trash in the menu.</p>
          <p role="status" className="text-sm">{error}</p>
          <button type="button" className="btn w-full" disabled={busy} onClick={() => run(() => setTrashed(photo, true))}>Move to Trash</button>
        </Modal>
      )}
    </figure>
  );
}
