"use client";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function QuickJoin() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/join?pin=${pin}`);
      }}
    >
      <Input
        inputMode="numeric"
        aria-label="Código de la sesión"
        placeholder="123456"
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className="h-14 text-center text-2xl font-black tracking-[0.2em] tabular"
      />
      <Button size="icon" type="submit" className="size-14 shrink-0" aria-label="Continuar" disabled={pin.length !== 6}>
        <ArrowRight className="!size-6" />
      </Button>
    </form>
  );
}
