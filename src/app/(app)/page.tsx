"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Carousel } from "@/components/carousel";
import { FolderForm } from "@/components/folder-form";
import { useGallery } from "@/components/providers/gallery";
import { QuoteStrip } from "@/components/quote-strip";

/** Home shows folders only. Photos appear after opening a folder. */
export default function Home() {
  const { profile, folders } = useGallery();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  useLayoutEffect(() => () => setAdding(false), []);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 py-16">
      <header className="px-6 text-center">
        <p className="text-sm font-medium tracking-wide text-accent">Private Gallery</p>
        <h1 className="mt-1 text-2xl font-semibold">{profile.name ? `Hi, ${profile.name}` : "Your folders"}</h1>
      </header>
      <Carousel folders={folders} onOpen={(f) => router.push(`/folder/${f.id}`)} onAdd={() => setAdding(true)} />
      <QuoteStrip />
      {adding && <FolderForm onClose={() => setAdding(false)} />}
    </main>
  );
}
