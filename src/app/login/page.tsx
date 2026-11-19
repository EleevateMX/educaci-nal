import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NuvemeterLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Acceso docente" };

export default function LoginPage() {
  return (
    <main className="nv-sky-bg flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-3">
        <Link href="/">
          <NuvemeterLogo showEndorsement />
        </Link>
        <ThemeToggle />
      </header>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
