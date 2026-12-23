"use client";

import { useLayoutEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { PhotoViewer, type Origin } from "@/components/photo-viewer";
import { useGallery } from "@/components/providers/gallery";
import { usePhotos } from "@/components/use-photos";
import { isProtected, type Photo } from "@/lib/types";

const TABS = ["All photos", "Favourites", "On this day"] as const;

/** Same month and day in an earlier year, by upload date or note date. */
function onThisDay(photo: Photo, now = new Date()) {
  const sameDay = (d: Date) => d.getMonth() === now.getMonth() && d.getDate() === now.getDate() && d.getFullYear() < now.getFullYear();
  const noteDate = photo.notes?.note_date;
  return sameDay(new Date(photo.created_at)) || Boolean(noteDate && sameDay(new Date(`${noteDate}T12:00:00`)));
}

export default function Library() {
  const { folders, unlocked } = useGallery();
  const { photos, error, reload, patch } = usePhotos();
  const [tab, setTab] = useState<(typeof TABS)[number]>("All photos");
  const [openId, setOpenId] = useState<string | null>(null);
  const [origin, setOrigin] = useState<Origin | null>(null);
  useLayoutEffect(() => () => setOpenId(null), []);

  const hidden = new Set(folders.filter((f) => isProtected(f) && !unlocked.has(f.id)).map((f) => f.id));
  const visible = (photos ?? []).filter((p) => !hidden.has(p.folder_id));
  const shown = visible.filter((p) => (tab === "Favourites" ? p.is_favourite : tab === "On this day" ? onThisDay(p) : true));
  const open = visible.find((p) => p.id === openId);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-4 pb-24">
      <h1 className="text-2xl font-semibold">Library</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={t === tab} onClick={() => setTab(t)} className={t === tab ? "btn" : "btn-ghost"}>{t}</button>
        ))}
      </div>
      {hidden.size > 0 && <p className="mt-3 text-sm text-ink/70">Photos in locked folders are not shown here.</p>}
      {error && <p role="alert" className="mt-4">{error}</p>}
      {photos === null ? (
        !error && <p className="mt-10 text-center" role="status">Loading photos…</p>
      ) : shown.length === 0 ? (
        <p className="mt-6 rounded-3xl border-2 border-dashed border-ink/30 p-10 text-center">
          {tab === "Favourites" ? "Double-tap a photo to add it here." : tab === "On this day" ? "Nothing from this day in past years yet." : "No photos yet."}
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {shown.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={(e) => {
                  setOrigin(e.currentTarget.getBoundingClientRect());
                  setOpenId(p.id);
                }} className="relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL */}
                <img src={p.url} alt={`Photo from ${new Date(p.created_at).toLocaleDateString()}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </button>
              {tab === "On this day" && p.notes?.text && <p className="mt-1 line-clamp-3 text-xs">{p.notes.text}</p>}
            </li>
          ))}
        </ul>
      )}
      <AnimatePresence>
        {open && <PhotoViewer key={open.id} photo={open} origin={origin} onClose={() => setOpenId(null)} onChanged={reload} onPatch={patch} />}
      </AnimatePresence>
    </main>
  );
}
