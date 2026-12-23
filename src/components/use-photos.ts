"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPhotos } from "@/lib/photos";
import type { Photo } from "@/lib/types";

/** Loads photos, and reloads whenever the page is shown again (signed URLs expire). */
export function usePhotos(folderId?: string, trashed = false) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setPhotos(await fetchPhotos({ folderId, trashed }));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your photos.");
    }
  }, [folderId, trashed]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount
    void reload();
  }, [reload]);

  // Keeps the list in step without re-signing every image.
  const patch = useCallback((id: string, changes: Partial<Photo>) => {
    setPhotos((list) => list?.map((p) => (p.id === id ? { ...p, ...changes } : p)) ?? null);
  }, []);

  return { photos, error, reload, patch };
}
