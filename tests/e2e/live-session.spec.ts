/**
 * Flujo completo contra Supabase real (local): docente crea y presenta,
 * dos estudiantes se unen por PIN y responden en tiempo real.
 *
 * Requisitos: `npx supabase start`, `npm run build`, `.env.local` con la URL y
 * la anon key locales. Ejecutar: `npm run test:e2e`.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";

const SHOTS = process.env.E2E_SHOTS_DIR;
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
};

async function teacherPage(browser: Browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept());
  const email = `docente+${Date.now()}@nuvemeter.test`;
  await page.goto("/login");
  await page.getByRole("tab", { name: "Crear cuenta" }).click();
  await page.getByLabel("Nombre").fill("Profra. Lucía");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("contraseña-segura-123");
  await page.getByRole("button", { name: "Crear cuenta docente" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return page;
}

async function studentJoin(browser: Browser, pin: string, nickname: string) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`/join?pin=${pin}`);
  await page.getByLabel("Tu nombre o apodo").fill(nickname);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/play\//);
  await expect(page.getByText(`¡Listo, ${nickname}!`)).toBeVisible();
  return page;
}

test("sesión en vivo de punta a punta", async ({ browser }) => {
  const host = await teacherPage(browser);
  await shot(host, "01-dashboard-vacio");

  // Crear presentación: encuesta (por defecto) + quiz + nube
  await host.getByRole("button", { name: "Nueva presentación" }).click();
  await expect(host).toHaveURL(/\/dashboard\/p\//);
  await host.getByLabel("Título de la presentación").fill("Ecosistemas — repaso");
  await host.getByLabel("Título de la presentación").blur();
  for (const type of ["Cuestionario", "Nube de palabras"]) {
    await host.getByRole("button", { name: "Agregar actividad" }).click();
    await host.getByRole("button", { name: type, exact: true }).click();
  }
  await expect(host.getByText("Guardado")).toBeVisible();
  await shot(host, "02-editor");

  await host.getByRole("button", { name: "Presentar" }).click();
  await expect(host).toHaveURL(/\/host\//);
  const pinText = (await host.locator("p.text-5xl").innerText()).replace(/\s/g, "");
  expect(pinText).toMatch(/^\d{6}$/);

  const ana = await studentJoin(browser, pinText, "Ana");
  const beto = await studentJoin(browser, pinText, "Beto");
  await expect(host.getByRole("listitem").filter({ hasText: /^Beto$/ })).toBeVisible(); // Realtime: participantes
  await shot(host, "03-host-lobby");

  // Proyección
  const present = await host.context().newPage();
  await present.goto(host.url().replace("/host/", "/present/"));
  await expect(present.getByText("2 participantes")).toBeVisible();
  await shot(present, "04-proyeccion-lobby");

  // 1) Encuesta
  await host.getByRole("button", { name: "Iniciar actividad 1" }).click();
  await expect(ana.getByRole("heading", { name: "¿Qué opinas?" })).toBeVisible();
  await shot(ana, "05-alumno-encuesta");
  await ana.getByRole("button", { name: "Opción A" }).click();
  await beto.getByRole("button", { name: "Opción B" }).click();
  await expect(ana.getByText("¡Respuesta enviada!")).toBeVisible();
  await expect(host.getByText("2 / 2 respuestas")).toBeVisible();
  await expect(present.getByText("2 respuestas", { exact: true })).toBeVisible();
  await shot(present, "06-proyeccion-encuesta");

  // 2) Cuestionario con puntos
  await host.getByRole("button", { name: "Siguiente (→)" }).click();
  await expect(ana.getByRole("heading", { name: "Pregunta del cuestionario" })).toBeVisible();
  await shot(ana, "07-alumno-quiz");
  await ana.getByRole("button", { name: "Respuesta correcta" }).click();
  await beto.getByRole("button", { name: "Distractor 1" }).click();
  await expect(host.getByText("2 / 2 respuestas")).toBeVisible();
  await expect(present.getByText("resultados ocultos")).toBeVisible();
  await host.getByRole("button", { name: "Revelar respuesta" }).click();
  await expect(ana.getByText("¡Correcto!")).toBeVisible();
  await expect(beto.getByText("Incorrecto")).toBeVisible();
  await shot(ana, "08-alumno-correcto");
  await shot(present, "09-proyeccion-quiz-revelado");

  await host.getByRole("button", { name: "Clasificación" }).click();
  await expect(beto.getByText("Clasificación")).toBeVisible();
  await expect(present.getByLabel("Podio")).toBeVisible();
  await shot(present, "10-proyeccion-podio");
  await host.getByRole("button", { name: "Ocultar podio" }).click();

  // 3) Nube de palabras
  await host.getByRole("button", { name: "Siguiente (→)" }).click();
  await expect(ana.getByLabel("Palabra 1")).toBeVisible();
  await ana.getByLabel("Palabra 1").fill("Fotosíntesis");
  await ana.getByLabel("Palabra 2").fill("energía");
  await ana.getByRole("button", { name: "Enviar" }).click();
  await beto.getByLabel("Palabra 1").fill("fotosintesis");
  await beto.getByRole("button", { name: "Enviar" }).click();
  await expect(present.getByRole("listitem").filter({ hasText: "fotosíntesis" })).toBeVisible();
  await shot(present, "11-proyeccion-nube");

  // Finalizar e informe
  await host.getByRole("button", { name: "Finalizar" }).click();
  await expect(host).toHaveURL(/\/dashboard\/s\//);
  await expect(host.getByText("Participantes")).toBeVisible();
  await expect(ana.getByText("¡Gracias por participar!")).toBeVisible();
  await shot(host, "12-informe");
  const download = host.waitForEvent("download");
  await host.getByRole("button", { name: "CSV respuestas" }).click();
  const csv = await (await download).path();
  const text = (await import("node:fs")).readFileSync(csv!, "utf8");
  expect(text).toContain("Ana");
  expect(text).toContain("Respuesta correcta");
});

test("modo clase inteligente: generar actividad desde un PDF", async ({ browser }) => {
  const host = await teacherPage(browser);
  // Crea un PDF de prueba con Chromium.
  const maker = await host.context().newPage();
  await maker.setContent(`<h1>La fotosíntesis</h1><p>La fotosíntesis es el proceso mediante el cual las plantas producen glucosa usando luz solar. Este proceso ocurre principalmente en los cloroplastos de las hojas. La clorofila es el pigmento que absorbe la luz y da el color verde a las plantas. Durante la fotosíntesis las plantas liberan oxígeno a la atmósfera como subproducto. El dióxido de carbono entra a las hojas a través de pequeños poros llamados estomas. Las raíces absorben el agua que también se necesita para la fotosíntesis.</p>`);
  const pdf = await maker.pdf();
  await maker.close();

  await host.getByRole("button", { name: "Generar con IA" }).click();
  await host.locator('input[type="file"]').setInputFiles({ name: "fotosintesis.pdf", mimeType: "application/pdf", buffer: pdf });
  await host.getByLabel("Tema").fill("Fotosíntesis");
  await shot(host, "13-ia-dialogo");
  await host.getByRole("button", { name: "Generar actividad" }).click();
  await expect(host).toHaveURL(/\/dashboard\/p\//, { timeout: 60_000 });
  await expect(host.getByText("Completa:").first()).toBeVisible();
  await shot(host, "14-ia-resultado");
});
