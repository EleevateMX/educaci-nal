import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nuvemeter — clases interactivas",
    short_name: "Nuvemeter",
    description: "Participa en clases en vivo con un PIN. Una app de Nuvora.",
    start_url: "/join",
    display: "standalone",
    background_color: "#fbfaff",
    theme_color: "#6a3df0",
    lang: "es",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
