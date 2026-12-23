"use client";

import { useState } from "react";
import { useGallery } from "@/components/providers/gallery";
import { createClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const { profile, email, userId, reload } = useGallery();
  const [message, setMessage] = useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { error } = await createClient()
      .from("profiles")
      .update({ name: String(form.get("name")).trim(), birthday: String(form.get("birthday")) || null })
      .eq("id", userId);
    setMessage(error ? "Could not save." : "Saved.");
    if (!error) await reload();
  }

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-16">
      <form onSubmit={save} className="space-y-4 rounded-3xl bg-card p-7">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="text-sm break-all text-ink/75">{email}</p>
        <label className="label">Name
          <input className="field" name="name" required maxLength={60} defaultValue={profile.name} />
        </label>
        <label className="label">Birthday
          <input className="field" name="birthday" type="date" min="1900-01-01" defaultValue={profile.birthday ?? ""} />
        </label>
        <p role="status" className="min-h-5 text-sm">{message}</p>
        <button className="btn w-full">Save</button>
      </form>
    </main>
  );
}
