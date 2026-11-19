import Link from "next/link";
import { LogOut } from "lucide-react";
import { NuvemeterLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme";
import { Button } from "@/components/ui/button";

export function TeacherShell({ children, name, isAdmin }: { children: React.ReactNode; name?: string | null; isAdmin?: boolean }) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/dashboard" aria-label="Mis presentaciones">
            <NuvemeterLogo />
          </Link>
          <div className="flex items-center gap-1">
            {isAdmin && (
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/admin">Administración</Link>
              </Button>
            )}
            {name && <span className="hidden text-sm font-semibold text-muted-foreground sm:inline">{name}</span>}
            <ThemeToggle />
            <form action="/auth/signout" method="post">
              <Button variant="ghost" size="icon" aria-label="Cerrar sesión" type="submit">
                <LogOut />
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
