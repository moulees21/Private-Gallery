import { getPublicSupabaseEnv } from "@/lib/env";

export default function Home() {
  const supabase = getPublicSupabaseEnv();

  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <section className="w-full max-w-md rounded-3xl bg-card px-6 py-8">
        <p className="text-sm font-medium tracking-wide text-accent">
          Private Gallery
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Your photos stay yours.
        </h1>
        <p className="mt-3 text-base leading-7 text-ink/80">
          The website is running on your computer. Sign-in, folders, and photos
          are added in the next steps.
        </p>
        <p className="mt-6 rounded-2xl bg-background/70 px-4 py-3 text-sm leading-6 text-ink/75">
          Supabase keys:{" "}
          <span className="font-medium text-ink">
            {supabase.isConfigured ? "found in .env.local" : "not added yet"}
          </span>
          . That connection is Step 2.
        </p>
      </section>
    </main>
  );
}
