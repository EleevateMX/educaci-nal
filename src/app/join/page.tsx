import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { NuvemeterLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Unirse" };

export default function JoinPage() {
  return (
    <main className="nv-sky-bg flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-3">
        <Link href="/" aria-label="Inicio">
          <NuvemeterLogo />
        </Link>
        <ThemeToggle />
      </header>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <Suspense>
          <JoinForm />
        </Suspense>
      </div>
    </main>
  );
}
