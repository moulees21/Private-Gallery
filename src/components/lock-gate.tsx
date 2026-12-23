"use client";

import Link from "next/link";
import { useState } from "react";
import { useGallery } from "@/components/providers/gallery";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createClient } from "@/lib/supabase/client";
import type { Folder } from "@/lib/types";

/** Asks for a folder password, or creates one the first time. */
export function LockGate({ folder }: { folder: Folder }) {
  const { email, unlock, reload } = useGallery();
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const creating = folder.password_hash === null;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const password = String(form.get("password"));
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      if (forgot) {
        // Proving the account password lets the owner reset a forgotten folder password.
        const check = await supabase.auth.signInWithPassword({ email, password });
        if (check.error) throw new Error("That is not your account password.");
        const { error } = await supabase.from("folders").update({ password_hash: null }).eq("id", folder.id);
        if (error) throw new Error("Could not reset the password.");
        await reload();
        setForgot(false);
        formElement.reset();
      } else if (creating) {
        if (password !== String(form.get("confirm"))) throw new Error("The two passwords do not match.");
        const { error } = await supabase.from("folders").update({ password_hash: await hashPassword(password) }).eq("id", folder.id);
        if (error) throw new Error("Could not save the password.");
        unlock(folder.id);
        await reload();
      } else if (await verifyPassword(password, folder.password_hash!)) {
        unlock(folder.id);
      } else {
        throw new Error("Wrong password.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
    setBusy(false);
  }

  return (
    <main className="flex flex-1 items-center justify-center p-5">
      <form key={forgot ? "forgot" : "open"} onSubmit={onSubmit} className="rise w-full max-w-sm space-y-4 rounded-3xl bg-card p-7 text-center">
        <p className="text-5xl">🔒</p>
        <h1 className="text-xl font-semibold">{folder.name}</h1>
        <p className="text-sm text-ink/75">
          {forgot ? "Enter your account password to set a new folder password." : creating ? "Create a password for this folder." : "Enter the folder password."}
        </p>
        <label className="label text-left">{forgot ? "Account password" : "Folder password"}
          <input className="field" name="password" type="password" required autoFocus minLength={creating && !forgot ? 4 : undefined} autoComplete={forgot ? "current-password" : "off"} />
        </label>
        {creating && !forgot && (
          <label className="label text-left">Repeat password
            <input className="field" name="confirm" type="password" required autoComplete="off" />
          </label>
        )}
        <p role="status" className="min-h-5 text-sm">{error}</p>
        <button className="btn w-full" disabled={busy}>{forgot ? "Continue" : creating ? "Create password" : "Unlock"}</button>
        <div className="flex justify-between text-sm">
          <Link href="/" className="link">Back</Link>
          {!creating && (
            <button type="button" className="link cursor-pointer" onClick={() => setForgot(!forgot)}>
              {forgot ? "I remember it" : "Forgot it?"}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
