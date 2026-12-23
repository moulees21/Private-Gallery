import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Loom",
    short_name: "Loom",
    description: "Your private photos.",
    start_url: "/",
    display: "standalone",
    background_color: "#0F172A",
    theme_color: "#0F172A",
    icons: [
      ...[48, 72, 96, 128, 144, 152, 192, 256, 384, 512].map((size) => ({ src: `/icons/loom-v2-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
      ...[192, 512].map((size) => ({ src: `/icons/loom-v2-maskable-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "maskable" as const })),
    ],
  };
}
