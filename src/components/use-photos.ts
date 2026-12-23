"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPhotos } from "@/lib/photos";
import type { Photo } from "@/lib/types";

/** Loads photos, and reloads whenever the page is shown again (signed URLs expire). */
export function usePhotos(folderId?: string) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setPhotos(await fetchPhotos({ folderId }));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your photos.");
    }
  }, [folderId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount
    void reload();
  }, [reload]);

  // Keeps the list in step without re-signing every image.
  const setFavourite = useCallback((id: string, value: boolean) => {
    setPhotos((list) => list?.map((p) => (p.id === id ? { ...p, is_favourite: value } : p)) ?? null);
  }, []);

  return { photos, error, reload, setFavourite };
}
