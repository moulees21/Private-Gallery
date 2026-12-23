"use client";

import { useEffect, useState } from "react";
import { useGallery } from "@/components/providers/gallery";
import { createClient } from "@/lib/supabase/client";

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

/** The home title: a greeting for the time of day and the number of saved photos. */
export function HomeGreeting() {
  const { profile } = useGallery();
  const [hello, setHello] = useState("Hello");
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    // The page is prerendered, so the hour is only known in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHello(greeting(new Date().getHours()));
    createClient()
      .from("photos")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .then((result) => setCount(result.error ? null : result.count));
  }, []);

  return (
    <header className="px-14 text-center">
      <p className="text-sm font-medium tracking-wide text-accent">Private Gallery</p>
      <h1 className="mt-1 text-2xl font-semibold break-words">{hello}{profile.name ? `, ${profile.name}` : ""}</h1>
      <p className="min-h-5 text-sm text-ink/70">
        {count === null ? "" : count === 0 ? "Your first memory is waiting." : `${count} ${count === 1 ? "memory" : "memories"} saved`}
      </p>
    </header>
  );
}
