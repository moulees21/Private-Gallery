"use client";

/* eslint-disable @next/next/no-location-assign-relative-destination -- a full reload drops the previous account's state */

import Link from "next/link";
import { useEffect, useState } from "react";
import { Modal } from "@/components/modal";
import { useInstallPrompt } from "@/components/pwa";
import { createClient } from "@/lib/supabase/client";

/** Three-dot menu shown on every screen. */
export function AppMenu() {
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const install = useInstallPrompt();

  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((_e, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function logOut() {
    await createClient().auth.signOut({ scope: "local" });
    // Full reload so nothing from this account stays in memory.
    location.assign("/login");
  }

  async function downloadApp() {
    setOpen(false);
    if (install) await install();
    else setHelp(true);
  }

  const item = "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-4 text-left hover:bg-ink/10";

  return (
    <>
      <div className="fixed top-3 right-3 z-30">
        <button type="button" className="icon-btn text-xl" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          ⋮
        </button>
        {open && (
          <>
            <button type="button" aria-label="Close menu" tabIndex={-1} className="fixed inset-0 -z-10 cursor-default" onClick={() => setOpen(false)} />
            <nav className="rise absolute right-0 mt-2 w-56 rounded-3xl bg-card p-2 shadow-2xl" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
              {signedIn && (
                <>
                  <Link className={item} href="/">🏠 Home</Link>
                  <Link className={item} href="/profile">👤 Profile</Link>
                  <Link className={item} href="/settings">⚙️ Settings</Link>
                  <Link className={item} href="/library">🖼️ Library</Link>
                  <Link className={item} href="/trash">🗑️ Trash</Link>
                </>
              )}
              <button type="button" className={item} onClick={downloadApp}>⬇️ Download App</button>
              {signedIn ? (
                <button type="button" className={item} onClick={logOut}>🚪 Log out</button>
              ) : (
                <Link className={item} href="/login">🔑 Log in</Link>
              )}
            </nav>
          </>
        )}
      </div>
      {help && (
        <Modal title="Install the app" onClose={() => setHelp(false)}>
          <ul className="space-y-3 text-sm leading-6">
            <li><b>iPhone or iPad:</b> open this site in Safari, tap the Share button, then “Add to Home Screen”.</li>
            <li><b>Android:</b> in Chrome, open the browser menu and tap “Install app” or “Add to Home screen”.</li>
            <li><b>Laptop:</b> in Chrome or Edge, click the install icon at the right of the address bar.</li>
          </ul>
          <p className="mt-4 text-sm text-ink/75">If it is already installed, open it from your home screen or desktop icon.</p>
        </Modal>
      )}
    </>
  );
}
