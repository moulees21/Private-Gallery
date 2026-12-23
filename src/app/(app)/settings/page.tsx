"use client";

import Link from "next/link";
import { BirthdayNotifications } from "@/components/notifications";

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-16">
      <div className="space-y-6 rounded-3xl bg-card p-7">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <BirthdayNotifications />
        <section>
          <h2 className="font-semibold">Password</h2>
          <Link href="/reset-password" className="btn-ghost mt-3">Change account password</Link>
        </section>
        <section className="text-sm text-ink/75">
          <p>Change themes with the 🎨 button. Rename a folder, change its emoji or password with ✎ inside the folder.</p>
        </section>
      </div>
    </main>
  );
}
