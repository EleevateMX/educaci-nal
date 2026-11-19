"use client";
import { ArrowRight, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ensureParticipantAuth, supabaseBrowser } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/utils";

const NICK_KEY = "nuvemeter:nickname";

export function JoinForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [pin, setPin] = useState(() => (params.get("pin") ?? "").replace(/\D/g, "").slice(0, 6));
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      setNickname(localStorage.getItem(NICK_KEY) ?? "");
    } catch {}
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 6) return setError("El código tiene 6 dígitos.");
    setBusy(true);
    setError(null);
    try {
      await ensureParticipantAuth();
      const { data, error } = await supabaseBrowser().rpc("join_session", { p_pin: pin, p_nickname: nickname.trim() || "Invitado" });
      if (error) throw error;
      try {
        localStorage.setItem(NICK_KEY, nickname.trim());
      } catch {}
      router.push(`/play/${(data as { session_id: string }).session_id}`);
    } catch (err) {
      setError(friendlyError((err as Error).message));
      setBusy(false);
    }
  };

  return (
    <Card className="w-full max-w-sm p-6 shadow-xl shadow-primary/10">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold">Únete a la clase</h1>
          <p className="text-sm text-muted-foreground">Sin registro. Escribe el código que ves en pantalla.</p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="pin">Código de 6 dígitos</Label>
          <Input
            id="pin"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            placeholder="123 456"
            value={pin.length > 3 ? `${pin.slice(0, 3)} ${pin.slice(3)}` : pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="h-16 text-center text-3xl font-black tracking-[0.2em] tabular"
            autoFocus={!pin}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="nick">Tu nombre o apodo</Label>
          <Input id="nick" maxLength={30} placeholder="Ej. Ana" value={nickname} onChange={(e) => setNickname(e.target.value)} autoFocus={!!pin} />
          <p className="text-xs text-muted-foreground">Aparece en la clasificación de cuestionarios. En actividades anónimas no se muestra.</p>
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
            {error}
          </p>
        )}
        <Button size="lg" type="submit" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <ArrowRight />} Entrar
        </Button>
      </form>
    </Card>
  );
}
