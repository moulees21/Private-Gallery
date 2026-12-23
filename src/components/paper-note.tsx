"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useGallery } from "@/components/providers/gallery";
import { createClient } from "@/lib/supabase/client";
import type { Note, Photo } from "@/lib/types";

/** A small crumpled ball of paper. */
export function PaperBall({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`drop-shadow-md ${className}`} aria-hidden>
      <path d="M13 3 24 2 33 8 38 18 35 29 27 37 15 38 6 31 2 21 5 10Z" fill="#f4ecd8" />
      <path d="M13 3 18 15 5 10ZM24 2 29 14 18 15ZM38 18 27 22 29 14ZM35 29 24 28 27 22ZM15 38 17 27 24 28ZM2 21 13 23 17 27Z" fill="#d9cdb0" />
      <path d="M18 15 29 14 27 22 24 28 17 27 13 23Z" fill="#fffaf0" />
      <path d="M13 3 18 15 13 23 2 21M29 14 33 8M27 22 38 18M24 28 27 37M17 27 6 31" fill="none" stroke="#b9aa88" strokeWidth="0.8" />
    </svg>
  );
}

/** The private note, written on a sheet that unfolds from a paper ball and crumples back. */
export function PaperNote({
  photo,
  onSaved,
  onClose,
}: {
  photo: Photo;
  onSaved: (note: Note | null) => void;
  onClose: () => void;
}) {
  const { userId } = useGallery();
  const [text, setText] = useState(photo.notes?.text ?? "");
  const [date, setDate] = useState(photo.notes?.note_date ?? "");
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // What to hand back once the paper has crumpled. Undefined means nothing changed.
  const result = useRef<Note | null | undefined>(undefined);
  const sheet = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    sheet.current?.focus();
    // Capture phase, so Escape does not also close a viewer underneath.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setClosing(true);
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      previous?.focus();
    };
  }, []);

  async function done(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    const unchanged = trimmed === (photo.notes?.text ?? "") && date === (photo.notes?.note_date ?? "");
    if (unchanged) return setClosing(true);

    setBusy(true);
    setError("");
    const table = createClient().from("notes");
    const note_date = date || null;
    const { error } = trimmed
      ? await table.upsert({ photo_id: photo.id, user_id: userId, text: trimmed, note_date }, { onConflict: "photo_id" })
      : await table.delete().eq("photo_id", photo.id);
    setBusy(false);
    if (error) return setError("Could not save the note. Please try again.");
    result.current = trimmed ? { id: photo.notes?.id ?? "", photo_id: photo.id, text: trimmed, note_date } : null;
    setClosing(true);
  }

  function finished(event: React.AnimationEvent) {
    if (!closing || event.target !== event.currentTarget) return;
    if (result.current !== undefined) onSaved(result.current);
    onClose();
  }

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Private note" className={`fixed inset-0 z-[60] flex overflow-y-auto bg-black/60 p-3 ${closing ? "paper-dim-out" : "paper-dim"}`}>
      <form ref={sheet} tabIndex={-1} onSubmit={done} onAnimationEnd={finished} className={`paper m-auto outline-none ${closing ? "paper-crumple" : "paper-unfold"}`}>
        <div aria-hidden className="paper-creases" />
        <div className="relative flex h-full flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2">
              Date
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11 border-b border-stone-500/50 bg-transparent font-sans text-base outline-none" />
            </label>
            <button type="button" onClick={() => setClosing(true)} aria-label="Close without saving" className="size-11 cursor-pointer text-xl">✕</button>
          </div>
          <textarea aria-label="Your memory" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Write the memory here…" className="paper-lines min-h-0 w-full flex-1 resize-none outline-none" />
          <p role="status" className="font-sans text-sm text-red-800">{error}</p>
          <button disabled={busy || closing} className="min-h-11 cursor-pointer self-end rounded-full bg-stone-800 px-6 font-sans font-semibold text-amber-50 disabled:opacity-60">
            {busy ? "Saving…" : "Done"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
