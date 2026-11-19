"use client";
import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn, friendlyError } from "@/lib/utils";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/dashboard";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "info"; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    // Si el navegador tenía una sesión anónima de estudiante, se cierra primero.
    const { data } = await sb.auth.getUser();
    if (data.user?.is_anonymous) await sb.auth.signOut();

    if (mode === "signin") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        setMsg({ type: "error", text: friendlyError(error.message) });
        setBusy(false);
        return;
      }
      router.replace(next);
      router.refresh();
    } else {
      const { data: su, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { display_name: name }, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      if (error) {
        setMsg({ type: "error", text: friendlyError(error.message) });
      } else if (su.session) {
        router.replace(next);
        router.refresh();
        return;
      } else {
        setMsg({ type: "info", text: "Te enviamos un correo para confirmar tu cuenta." });
      }
      setBusy(false);
    }
  };

  return (
    <Card className="w-full max-w-sm p-6 shadow-xl shadow-primary/10">
      <div className="mb-5 grid grid-cols-2 rounded-full bg-muted p-1 text-sm font-semibold" role="tablist">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn("rounded-full py-2 transition-colors", mode === m ? "bg-card shadow-sm" : "text-muted-foreground")}
          >
            {m === "signin" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode === "signup" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nombre</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoComplete="name" />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Correo</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Contraseña</Label>
          <Input
            id="password"
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
          />
        </div>
        {msg && (
          <p role="alert" className={cn("rounded-xl px-3 py-2 text-sm font-semibold", msg.type === "error" ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground")}>
            {msg.text}
          </p>
        )}
        <Button type="submit" size="lg" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          {mode === "signin" ? "Entrar" : "Crear cuenta docente"}
        </Button>
      </form>
    </Card>
  );
}
