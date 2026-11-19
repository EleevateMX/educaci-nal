import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Nuvemeter — clases interactivas en vivo", template: "%s · Nuvemeter" },
  description:
    "Nuvemeter, de Nuvora: encuestas, cuestionarios, nubes de palabras y preguntas anónimas en tiempo real. Tus estudiantes participan desde el celular con un PIN, sin registrarse.",
  applicationName: "Nuvemeter",
  appleWebApp: { capable: true, title: "Nuvemeter", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#6a3df0" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0d22" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${jakarta.variable} font-sans antialiased`}>
        <ThemeProvider>{children}</ThemeProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
