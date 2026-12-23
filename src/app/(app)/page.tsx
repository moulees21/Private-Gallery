"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Carousel } from "@/components/carousel";
import { FolderForm } from "@/components/folder-form";
import { GreetingCard } from "@/components/greeting-card";
import { HomeQuote } from "@/components/home-quote";
import { useGallery } from "@/components/providers/gallery";
import { QuoteStrip } from "@/components/quote-strip";
import { ShootingStar } from "@/components/shooting-star";

/** Home shows folders only. Photos appear after opening a folder. */
export default function Home() {
  const { profile, folders } = useGallery();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  useLayoutEffect(() => () => setAdding(false), []);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 pt-14 pb-20 lg:gap-6 lg:pt-16 lg:pb-24">
      <ShootingStar />
      <header className="px-6 text-center">
        <p className="text-sm font-medium tracking-wide text-accent">Private Gallery</p>
        <h1 className="mt-1 text-2xl font-semibold">{profile.name ? `Hi, ${profile.name}` : "Your folders"}</h1>
      </header>
      {/* Phones stack quote, folders, card. Laptops place them side by side. */}
      <div className="grid w-full grid-cols-1 items-center justify-items-center gap-2 lg:grid-cols-[minmax(0,1fr)_33rem_minmax(0,1fr)] lg:gap-2 lg:px-4">
        <HomeQuote />
        <div className="w-full min-w-0">
          <Carousel folders={folders} onOpen={(f) => router.push(`/folder/${f.id}`)} onAdd={() => setAdding(true)} />
        </div>
        <div className="flex w-full justify-center px-5 lg:px-0">
          <GreetingCard />
        </div>
      </div>
      <QuoteStrip />
      {adding && <FolderForm onClose={() => setAdding(false)} />}
    </main>
  );
}
