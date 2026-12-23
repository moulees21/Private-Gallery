import type { Metadata, Viewport } from "next";
import { Caveat, Geist, Geist_Mono } from "next/font/google";
import { AppMenu } from "@/components/app-menu";
import { Background } from "@/components/background";
import { Intro } from "@/components/intro";
import { Motion } from "@/components/motion";
import { ThemeProvider } from "@/components/providers/theme";
import { UpdateBanner } from "@/components/pwa";
import { ThemePicker } from "@/components/theme-picker";
import { BOOT_SCRIPT } from "@/lib/themes";
import "./globals.css";

// Handwriting for the home quote and paper notes.
const hand = Caveat({ variable: "--font-caveat", subsets: ["latin"] });
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Loom",
  description:
    "A private photo gallery for a small circle of friends and family. Each person only sees their own photos.",
  applicationName: "Loom",
  appleWebApp: { capable: true, title: "Loom", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/loom-v2-192.png", apple: "/icons/loom-v2-apple-touch.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0F172A" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${hand.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col text-ink">
        <Motion>
          <ThemeProvider>
            <Intro />
            <Background />
            <UpdateBanner />
            <AppMenu />
            {children}
            <ThemePicker />
          </ThemeProvider>
        </Motion>
      </body>
    </html>
  );
}
