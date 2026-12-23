"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Carousel } from "@/components/carousel";
import { FolderForm } from "@/components/folder-form";
import { HomeGreeting } from "@/components/home-greeting";
import { HomeQuote } from "@/components/home-quote";
import { MusicNotes } from "@/components/music-notes";
import { useGallery } from "@/components/providers/gallery";
import { QuoteStrip } from "@/components/quote-strip";
import { ShootingStar } from "@/components/shooting-star";
import { SolarSystem } from "@/components/solar-system";

/** Home shows folders only. Photos appear after opening a folder. */
export default function Home() {
  const { folders } = useGallery();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  useLayoutEffect(() => () => setAdding(false), []);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 pt-14 pb-20 lg:gap-6 lg:pt-16 lg:pb-24">
      <ShootingStar />
      <MusicNotes />
      <HomeGreeting />
      {/* Phones stack quote, folders, planets. Laptops place them side by side. */}
      <div className="grid w-full grid-cols-1 items-center justify-items-center gap-2 lg:grid-cols-[minmax(0,1fr)_33rem_minmax(0,1fr)] lg:gap-2 lg:px-4">
        <HomeQuote />
        <div className="w-full min-w-0">
          <Carousel folders={folders} onOpen={(f) => router.push(`/folder/${f.id}`)} onAdd={() => setAdding(true)} />
        </div>
        <div className="flex w-full justify-center px-5 lg:px-0">
          <SolarSystem />
        </div>
      </div>
      <QuoteStrip />
      {adding && <FolderForm onClose={() => setAdding(false)} />}
    </main>
  );
}
