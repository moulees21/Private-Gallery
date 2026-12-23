"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FolderForm } from "@/components/folder-form";
import { LockGate } from "@/components/lock-gate";
import { useGallery } from "@/components/providers/gallery";
import { Roller } from "@/components/roller";
import { usePhotos } from "@/components/use-photos";
import { uploadPhoto } from "@/lib/photos";
import { isProtected, type Folder } from "@/lib/types";

export function FolderView() {
  const { id } = useParams<{ id: string }>();
  const { folders, unlocked, lock } = useGallery();
  const folder = folders.find((f) => f.id === id);

  // Leaving the folder locks it again.
  useLayoutEffect(() => () => lock(id), [id, lock]);

  if (!folder) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4">
        <p>That folder is not here.</p>
        <Link className="btn" href="/">Go home</Link>
      </main>
    );
  }
  if (isProtected(folder) && !unlocked.has(folder.id)) return <LockGate folder={folder} />;
  return <FolderPhotos key={folder.id} folder={folder} />;
}

function FolderPhotos({ folder }: { folder: Folder }) {
  const { userId, setPickingFiles } = useGallery();
  const router = useRouter();
  const { photos, error, reload, setFavourite } = usePhotos(folder.id);
  const [settings, setSettings] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; part: number } | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => () => setSettings(false), []);

  useEffect(() => {
    const field = input.current;
    const release = () => setPickingFiles(false);
    const onFocus = () => setTimeout(release, 1000);
    field?.addEventListener("cancel", release);
    window.addEventListener("focus", onFocus);
    return () => {
      field?.removeEventListener("cancel", release);
      window.removeEventListener("focus", onFocus);
      release();
    };
  }, [setPickingFiles]);

  async function onFiles(event: React.ChangeEvent<HTMLInputElement>) {
    setPickingFiles(false);
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const failed: string[] = [];
    setProblems([]);
    for (const [done, file] of files.entries()) {
      setProgress({ done, total: files.length, part: 0 });
      try {
        await uploadPhoto(file, userId, folder.id, (part) => setProgress({ done, total: files.length, part }));
      } catch (e) {
        failed.push(e instanceof Error ? e.message : `Could not upload ${file.name}.`);
      }
    }
    setProgress(null);
    setProblems(failed);
    await reload();
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col pt-3 pb-16">
      <header className="flex items-center gap-1.5 pr-16 pl-3 sm:gap-2">
        <Link href="/" className="icon-btn" aria-label="Back to home">←</Link>
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold">{folder.emoji} {folder.name}</h1>
        <button type="button" className="icon-btn" aria-label="Folder settings" onClick={() => setSettings(true)}>✎</button>
        <button
          type="button"
          className="btn shrink-0 max-sm:size-11 max-sm:px-0"
          aria-label="Upload photos"
          disabled={progress !== null}
          onClick={() => {
            setPickingFiles(true);
            input.current?.click();
          }}
        >
          <span aria-hidden className="text-xl sm:hidden">⬆</span>
          <span className="max-sm:hidden">Upload</span>
        </button>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={onFiles} />
      </header>

      {progress && (
        <div className="px-4 pt-3" role="status">
          <p className="mb-1 text-sm">Uploading {progress.done + 1} of {progress.total}…</p>
          <progress className="h-2 w-full accent-(--accent)" max={progress.total} value={progress.done + progress.part} />
        </div>
      )}
      {[error, ...problems].filter(Boolean).map((message, i) => (
        <p key={i} role="alert" className="mx-4 mt-3 rounded-2xl bg-card px-4 py-2 text-sm">{message}</p>
      ))}

      {photos === null ? (
        !error && <p className="p-10 text-center" role="status">Loading photos…</p>
      ) : photos.length === 0 ? (
        <div className="m-6 flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-ink/30 px-6 py-16 text-center">
          <span className="text-7xl">📷</span>
          <p>No photos yet, tap upload to add your first one</p>
        </div>
      ) : (
        <div className="mt-2">
          <Roller photos={photos} onChanged={reload} onFavourite={setFavourite} />
        </div>
      )}

      {settings && (
        <FolderForm folder={folder} onClose={() => setSettings(false)} onDeleted={() => router.replace("/")} />
      )}
    </main>
  );
}
