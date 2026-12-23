import { BirthdayGreeting } from "@/components/birthday";
import { GalleryProvider } from "@/components/providers/gallery";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <GalleryProvider>
      {children}
      <BirthdayGreeting />
    </GalleryProvider>
  );
}
