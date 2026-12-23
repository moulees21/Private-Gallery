"use client";

/* eslint-disable @next/next/no-location-assign-relative-destination -- a full reload drops the previous account's state */

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "reset";

const TITLES: Record<Mode, [string, string, string]> = {
  login: ["Welcome back", "Log in to see your photos.", "Log in"],
  signup: ["Create your gallery", "Your photos are visible only to you.", "Sign up"],
  forgot: ["Forgot password", "We will email you a reset link.", "Send reset link"],
  reset: ["New password", "Choose a new password.", "Save password"],
};

export function AuthForm({ mode }: { mode: Mode }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [today, setToday] = useState<string>();
  const [title, intro, action] = TITLES[mode];

  useEffect(() => {
    // Set in the browser: the page is prerendered, so the server's date would be stale.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(new Date().toLocaleDateString("en-CA"));
    if (mode === "login" && location.search.includes("link=expired")) {
      setMessage("That email link has expired or was already used. Try again.");
    }
  }, [mode]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const callback = `${location.origin}/auth/callback`;
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        location.assign("/");
        return;
      }
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: callback,
            data: { name: String(form.get("name")).trim(), birthday: String(form.get("birthday")) },
          },
        });
        if (error) throw error;
        if (data.session) {
          location.assign("/");
          return;
        }
        setMessage("Check your email and tap the confirmation link, then log in.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${callback}?next=/reset-password`,
        });
        if (error) throw error;
        setMessage("If that email has an account, a reset link is on its way. Open it in this same browser.");
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        location.assign("/");
        return;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-20">
      <section className="rise w-full max-w-sm rounded-3xl bg-card/90 p-7 shadow-2xl">
        <p className="text-sm font-medium tracking-wide text-accent">Private Gallery</p>
        <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-ink/75">{intro}</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <>
              <label className="label">Name
                <input className="field" name="name" autoComplete="name" required maxLength={60} />
              </label>
              <label className="label">Birthday
                <input className="field" name="birthday" type="date" required min="1900-01-01" max={today} />
              </label>
            </>
          )}
          {mode !== "reset" && (
            <label className="label">Email
              <input className="field" name="email" type="email" autoComplete="email" required />
            </label>
          )}
          {mode !== "forgot" && (
            <label className="label">Password
              <input
                className="field"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={mode === "login" ? undefined : 8}
              />
            </label>
          )}
          <p role="status" className="min-h-5 text-sm text-ink">{message}</p>
          <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : action}</button>
        </form>

        <nav className="mt-5 flex justify-between gap-3 text-sm">
          {mode === "login" && (
            <>
              <Link className="link" href="/signup">Create account</Link>
              <Link className="link" href="/forgot-password">Forgot password?</Link>
            </>
          )}
          {(mode === "signup" || mode === "forgot") && <Link className="link" href="/login">Back to log in</Link>}
        </nav>
      </section>
    </main>
  );
}
