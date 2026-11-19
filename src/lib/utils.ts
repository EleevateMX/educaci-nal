import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function downloadText(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "nuvemeter";
}

/** Traduce códigos de error de las RPC a mensajes para el usuario. */
export function friendlyError(message: string | undefined | null): string {
  const m = message ?? "";
  const map: Record<string, string> = {
    session_not_found: "No encontramos una sesión activa con ese código.",
    session_locked: "La sala está cerrada a nuevos participantes.",
    already_answered: "Ya respondiste esta actividad.",
    already_voted: "Ya votaste por esta pregunta.",
    slide_closed: "La votación de esta actividad está cerrada.",
    time_up: "Se acabó el tiempo.",
    invalid_response: "Respuesta no válida.",
    limit_reached: "Alcanzaste el límite de preguntas.",
    empty_presentation: "Agrega al menos una actividad antes de presentar.",
    forbidden: "No tienes permiso para esta acción.",
    not_a_participant: "Primero únete a la sesión con el código.",
    "Anonymous sign-ins are disabled": "Activa los inicios de sesión anónimos en Supabase (Auth → Providers).",
    "Invalid login credentials": "Correo o contraseña incorrectos.",
  };
  for (const [k, v] of Object.entries(map)) if (m.includes(k)) return v;
  return m || "Ocurrió un error inesperado.";
}
