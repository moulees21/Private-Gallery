"use client";

import { useEffect, useState } from "react";
import { useGallery } from "@/components/providers/gallery";
import { createClient } from "@/lib/supabase/client";

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Greeting for the time of day and the number of saved photos. */
export function GreetingCard() {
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
    <aside className="w-full max-w-xs rounded-3xl border border-ink/10 bg-card/70 px-4 py-2.5 text-center lg:p-5 shadow-xl">
      <p className="text-lg font-semibold break-words">{hello}{profile.name ? `, ${profile.name}` : ""}</p>
      {count !== null && (
        <p className="text-sm text-ink/80 lg:mt-2">
          {count === 0 ? "Your first memory is waiting." : (
            <><span className="mr-1.5 text-lg font-semibold text-accent lg:mr-0 lg:block lg:text-3xl">{count}</span>{count === 1 ? "memory saved" : "memories saved"}</>
          )}
        </p>
      )}
    </aside>
  );
}
