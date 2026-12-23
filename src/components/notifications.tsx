"use client";

import { useEffect, useState } from "react";
import { useGallery } from "@/components/providers/gallery";
import { rememberForNotifications } from "@/lib/birthday";
import { createClient } from "@/lib/supabase/client";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function toBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

/** Turns the birthday push notification on or off for this device. */
export function BirthdayNotifications() {
  const { userId, profile, reload } = useGallery();
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const saved = (Array.isArray(profile.push_subscription) ? profile.push_subscription : []) as PushSubscriptionJSON[];
  const enabled = endpoint !== null && saved.some((s) => s.endpoint === endpoint);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = await reg?.pushManager?.getSubscription();
      setEndpoint(sub?.endpoint ?? null);
    });
  }, []);

  async function store(list: PushSubscriptionJSON[]) {
    const { error } = await createClient().from("profiles").update({ push_subscription: list }).eq("id", userId);
    if (error) throw new Error("Could not save the setting.");
    await reload();
  }

  async function toggle() {
    setMessage("");
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (!reg?.pushManager) {
        throw new Error("Notifications work on the live site. On iPhone, add the app to the home screen and open it from there.");
      }
      if (enabled) {
        await (await reg.pushManager.getSubscription())?.unsubscribe();
        await store(saved.filter((s) => s.endpoint !== endpoint));
        setEndpoint(null);
        return;
      }
      if (!PUBLIC_KEY) throw new Error("Notifications are not set up yet (missing VAPID key).");
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications are blocked in your browser settings.");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(PUBLIC_KEY) });
      // Keep up to five devices per person.
      await store([...saved.filter((s) => s.endpoint !== sub.endpoint), sub.toJSON()].slice(-5));
      await rememberForNotifications(userId);
      setEndpoint(sub.endpoint);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not change notifications.");
    }
  }

  return (
    <section>
      <h2 className="font-semibold">Birthday notification</h2>
      <p className="mt-1 text-sm text-ink/75">Get a birthday wish on this device.</p>
      <button type="button" className="btn-ghost mt-3" onClick={toggle}>{enabled ? "Turn off" : "Turn on"}</button>
      <p role="status" className="mt-2 text-sm">{message}</p>
    </section>
  );
}
