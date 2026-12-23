"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Modal } from "@/components/modal";
import { PaperBall } from "@/components/paper-note";
import { PasswordInput } from "@/components/password-input";
import { useGallery } from "@/components/providers/gallery";
import { usePhotos } from "@/components/use-photos";
import { verifyPassword } from "@/lib/password";
import { deletePhoto, setTrashed } from "@/lib/photos";
import { isProtected, type Folder, type Photo } from "@/lib/types";

type Ask = { kind: "one"; photo: Photo } | { kind: "all" } | { kind: "unlock"; folder: Folder } | null;

export default function Trash() {
  const { folders, unlocked, unlock, lock } = useGallery();
  const { photos, error, reload } = usePhotos(undefined, true);
  const [ask, setAsk] = useState<Ask>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const openedHere = useRef(new Set<string>());

  // Folders unlocked on this page lock again when leaving it.
  useLayoutEffect(() => {
    const opened = openedHere.current;
    return () => {
      opened.forEach(lock);
      opened.clear();
      setAsk(null);
    };
  }, [lock]);

  const hidden = new Set(folders.filter((f) => isProtected(f) && !unlocked.has(f.id)).map((f) => f.id));
  const all = photos ?? [];
  const shown = all.filter((p) => !hidden.has(p.folder_id));
  const lockedCount = all.length - shown.length;
  const lockedFolders = folders.filter((f) => hidden.has(f.id) && all.some((p) => p.folder_id === f.id));

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setProblem("");
    try {
      await work();
      setAsk(null);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Something went wrong.");
    }
    await reload();
    setBusy(false);
  }

  function unlockFolder(event: React.FormEvent<HTMLFormElement>, folder: Folder) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    void run(async () => {
      if (!(await verifyPassword(password, folder.password_hash!))) throw new Error("Wrong password.");
      openedHere.current.add(folder.id);
      unlock(folder.id);
    });
  }

  function close() {
    setAsk(null);
    setProblem("");
  }

  return (
    <main className="fade-in mx-auto w-full max-w-4xl flex-1 px-4 pt-4 pb-24">
      <h1 className="pr-14 text-2xl font-semibold">Trash</h1>
      <p className="mt-1 text-sm text-ink/70">Photos stay here until you delete them forever.</p>
      {all.length > 0 && (
        <button type="button" className="btn-ghost mt-4" disabled={busy} onClick={() => setAsk({ kind: "all" })}>Empty Trash</button>
      )}
      {lockedFolders.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span>Photos from locked folders are hidden.</span>
          {lockedFolders.filter((f) => f.password_hash).map((f) => (
            <button key={f.id} type="button" className="btn-ghost" onClick={() => setAsk({ kind: "unlock", folder: f })}>🔒 Unlock {f.name}</button>
          ))}
        </div>
      )}
      {(error || (problem && !ask)) && <p role="alert" className="mt-4">{error || problem}</p>}

      {photos === null ? (
        !error && <p className="mt-10 text-center" role="status">Loading…</p>
      ) : all.length === 0 ? (
        <p className="mt-6 rounded-3xl border-2 border-dashed border-ink/30 p-10 text-center">Trash is empty.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shown.map((p) => (
            <li key={p.id} className="rounded-2xl bg-card p-2">
              <div className="relative aspect-square overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL */}
                <img src={p.url} alt={`Deleted photo from ${new Date(p.created_at).toLocaleDateString()}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                {p.notes?.text && <PaperBall className="absolute top-1 right-1 size-8" />}
              </div>
              <button type="button" className="btn mt-2 w-full" disabled={busy} onClick={() => run(() => setTrashed(p, false))}>Restore</button>
              <button type="button" className="btn-ghost mt-2 w-full px-2 text-sm" disabled={busy} onClick={() => setAsk({ kind: "one", photo: p })}>Delete forever</button>
            </li>
          ))}
        </ul>
      )}

      {ask?.kind === "one" && (
        <Modal title="Delete forever?" onClose={close}>
          <p className="mb-4 text-sm">This photo and its note cannot be brought back.</p>
          <p role="status" className="text-sm">{problem}</p>
          <button type="button" className="btn w-full" disabled={busy} onClick={() => run(() => deletePhoto(ask.photo))}>Delete forever</button>
        </Modal>
      )}
      {ask?.kind === "all" && (
        <Modal title="Empty the whole Trash?" onClose={close}>
          <p className="mb-4 text-sm">
            {all.length === 1 ? "1 photo and its note" : `${all.length} photos and their notes`} will be deleted forever
            {lockedCount > 0 ? `, including ${lockedCount} hidden from locked folders` : ""}. This cannot be undone.
          </p>
          <p role="status" className="text-sm">{problem}</p>
          <button
            type="button"
            className="btn w-full"
            disabled={busy}
            onClick={() => run(async () => {
              for (const photo of all) await deletePhoto(photo);
            })}
          >
            {busy ? "Deleting…" : "Yes, empty Trash"}
          </button>
        </Modal>
      )}
      {ask?.kind === "unlock" && (
        <Modal title={`Unlock ${ask.folder.name}`} onClose={close}>
          <form onSubmit={(e) => unlockFolder(e, ask.folder)} className="space-y-4">
            <PasswordInput label="Folder password" name="password" required autoFocus autoComplete="off" />
            <p role="status" className="text-sm">{problem}</p>
            <button className="btn w-full" disabled={busy}>Unlock</button>
          </form>
        </Modal>
      )}
    </main>
  );
}
