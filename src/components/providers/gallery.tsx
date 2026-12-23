"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { rememberForNotifications } from "@/lib/birthday";
import { createClient } from "@/lib/supabase/client";
import type { Folder, Profile } from "@/lib/types";

type Gallery = {
  userId: string;
  email: string;
  profile: Profile;
  folders: Folder[];
  reload: () => Promise<void>;
  /** Folders whose password was entered. Memory only, so a refresh locks them. */
  unlocked: ReadonlySet<string>;
  unlock: (folderId: string) => void;
  lock: (folderId: string) => void;
  /** True while the file picker is open, which some phones report as leaving the app. */
  setPickingFiles: (value: boolean) => void;
};

const GalleryContext = createContext<Gallery | null>(null);
const picking = { current: false };
const setPickingFiles = (value: boolean) => {
  picking.current = value;
};

export function GalleryProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Pick<Gallery, "userId" | "email" | "profile" | "folders"> | null>(null);
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState<ReadonlySet<string>>(new Set());

  const reload = useCallback(async () => {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- clear all state
      window.location.assign("/login");
      return;
    }
    const [profile, folders] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", auth.user.id).single(),
      supabase.from("folders").select("*").order("sort_order").order("created_at"),
    ]);
    if (profile.error || folders.error) {
      setError("Could not load your gallery. Check your connection and refresh.");
      return;
    }
    setError("");
    setData({
      userId: auth.user.id,
      email: auth.user.email ?? "",
      profile: profile.data as Profile,
      folders: folders.data as Folder[],
    });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount
    void reload();
    // Used by the birthday reminder. Ignored if migration 002 has not been run.
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: s }) => {
      if (!s.session) return;
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      void supabase.from("profiles").update({ timezone }).eq("id", s.session.user.id).then();
    });
  }, [reload]);

  // Devices that already had notifications on need the id saved too.
  useEffect(() => {
    const saved = data?.profile.push_subscription;
    if (!Array.isArray(saved) || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = await reg?.pushManager?.getSubscription();
      if (sub && saved.some((s) => s.endpoint === sub.endpoint)) await rememberForNotifications(data!.userId);
    });
  }, [data]);

  // Auto-lock when switching apps or tabs.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && !picking.current) setUnlocked(new Set());
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const unlock = useCallback((id: string) => setUnlocked((s) => new Set(s).add(id)), []);
  const lock = useCallback((id: string) => {
    setUnlocked((s) => {
      const next = new Set(s);
      next.delete(id);
      return next;
    });
  }, []);

  if (!data) {
    return (
      <main className="flex flex-1 items-center justify-center p-8 text-center text-ink/80" role="status">
        {error || "Opening your gallery…"}
      </main>
    );
  }

  return (
    <GalleryContext value={{ ...data, reload, unlocked, unlock, lock, setPickingFiles }}>
      {children}
    </GalleryContext>
  );
}

export function useGallery() {
  const value = useContext(GalleryContext);
  if (!value) throw new Error("useGallery needs GalleryProvider");
  return value;
}
