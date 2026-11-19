/**
 * Pruebas de integración de la base de datos (RLS + RPC) contra Postgres real.
 * Requiere TEST_DATABASE_URL apuntando a un servidor donde se pueda crear la
 * base `nuvemeter_test` (ver README → Pruebas).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..");
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres@127.0.0.1:54329/postgres";
const DB_NAME = "nuvemeter_test";

let db: Client;

type User = { id: string; anonymous: boolean };

async function as<T = Record<string, unknown>>(user: User | null, sql: string, params: unknown[] = []) {
  await db.query("begin");
  try {
    await db.query("set local role authenticated");
    const claims = user ? { sub: user.id, role: "authenticated", is_anonymous: user.anonymous } : {};
    await db.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    const res = await db.query(sql, params);
    await db.query("commit");
    return res.rows as T[];
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}

async function createUser(anonymous: boolean, email?: string): Promise<User> {
  const id = randomUUID();
  await db.query("insert into auth.users (id, email, is_anonymous) values ($1, $2, $3)", [id, email ?? null, anonymous]);
  return { id, anonymous };
}

beforeAll(async () => {
  const admin = new Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${DB_NAME} with (force)`);
  await admin.query(`create database ${DB_NAME}`);
  await admin.end();

  const url = new URL(ADMIN_URL);
  url.pathname = `/${DB_NAME}`;
  db = new Client({ connectionString: url.toString() });
  await db.connect();
  for (const f of ["supabase/tests/auth_stub.sql", "supabase/migrations/20261119000000_init.sql", "supabase/tests/grants.sql"]) {
    await db.query(readFileSync(join(ROOT, f), "utf8"));
  }
});

afterAll(async () => {
  await db?.end();
});

describe("base de datos Nuvemeter", () => {
  let teacher: User;
  let other: User;
  let s1: User;
  let s2: User;
  let presentationId: string;
  const slides: Record<string, string> = {};
  let sessionId: string;
  let pin: string;

  it("crea perfil sólo para usuarios no anónimos", async () => {
    teacher = await createUser(false, "docente@escuela.mx");
    other = await createUser(false, "otro@escuela.mx");
    s1 = await createUser(true);
    s2 = await createUser(true);
    const { rows } = await db.query("select id, display_name, role from public.profiles order by display_name");
    expect(rows.map((r) => r.display_name)).toEqual(["docente", "otro"]);
    expect(rows.every((r) => r.role === "teacher")).toBe(true);
  });

  it("un anónimo no puede crear presentaciones", async () => {
    await expect(as(s1, "insert into presentations (title) values ('x') returning id")).rejects.toThrow(/row-level security/);
  });

  it("el docente crea una presentación con actividades", async () => {
    const [p] = await as<{ id: string }>(teacher, "insert into presentations (title) values ('Fotosíntesis') returning id");
    presentationId = p.id;
    const defs: [string, string, unknown, unknown, unknown][] = [
      ["poll", "¿Qué te gusta más?", [{ id: "a", label: "Plantas" }, { id: "b", label: "Animales" }], null, {}],
      ["quiz", "¿Qué gas liberan las plantas?", [{ id: "a", label: "O2" }, { id: "b", label: "CO2" }], ["a"], { time_limit: 20, points: 1000 }],
      ["truefalse", "La clorofila es verde", [], true, { time_limit: 10 }],
      ["wordcloud", "Una palabra sobre el tema", [], null, { max_words: 2 }],
      ["scale", "¿Qué tan claro fue?", [], null, { scale_min: 1, scale_max: 5 }],
      ["ranking", "Ordena", [{ id: "a", label: "Luz" }, { id: "b", label: "Agua" }, { id: "c", label: "CO2" }], null, {}],
      ["open", "¿Dudas?", [], null, {}],
      ["qa", "Pregunta anónima", [], null, { max_per_user: 2 }],
    ];
    let pos = 0;
    for (const [type, title, options, correct, settings] of defs) {
      const [s] = await as<{ id: string }>(
        teacher,
        "insert into slides (presentation_id, position, type, title, options, correct, settings) values ($1,$2,$3,$4,$5,$6,$7) returning id",
        [presentationId, pos++, type, title, JSON.stringify(options), correct === null ? null : JSON.stringify(correct), JSON.stringify(settings)],
      );
      slides[type] = s.id;
    }
    expect(Object.keys(slides)).toHaveLength(8);
  });

  it("otro docente no ve ni edita la presentación ajena", async () => {
    expect(await as(other, "select * from presentations where id = $1", [presentationId])).toHaveLength(0);
    expect(await as(other, "select * from slides where presentation_id = $1", [presentationId])).toHaveLength(0);
    expect(await as(other, "update presentations set title = 'hack' where id = $1 returning id", [presentationId])).toHaveLength(0);
    await expect(as(other, "select start_session($1)", [presentationId])).rejects.toThrow(/forbidden/);
  });

  it("inicia sesión con PIN de 6 dígitos", async () => {
    const [row] = await as<{ s: { id: string; pin: string; current_slide_id: string } }>(
      teacher,
      "select to_jsonb(start_session($1)) as s",
      [presentationId],
    );
    sessionId = row.s.id;
    pin = row.s.pin;
    expect(pin).toMatch(/^\d{6}$/);
    expect(row.s.current_slide_id).toBe(slides.poll);
  });

  it("los estudiantes se unen con PIN (idempotente)", async () => {
    const [j1] = await as<{ r: { session_id: string } }>(s1, "select join_session($1, 'Ana') as r", [pin]);
    expect(j1.r.session_id).toBe(sessionId);
    await as(s1, "select join_session($1, 'Ana otra vez') as r", [pin]);
    await as(s2, "select join_session($1, 'Beto') as r", [pin]);
    const { rows } = await db.query("select count(*)::int as n from participants where session_id = $1", [sessionId]);
    expect(rows[0].n).toBe(2);
    await expect(as(s1, "select join_session('000000', 'x')")).rejects.toThrow(/session_not_found|forbidden/);
  });

  it("el estudiante no puede leer las diapositivas (ni la respuesta correcta)", async () => {
    expect(await as(s1, "select * from slides")).toHaveLength(0);
    expect(await as(s1, "select * from sessions where id = $1", [sessionId])).toHaveLength(1);
  });

  it("no acepta respuestas antes de abrir la diapositiva", async () => {
    await expect(
      as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.poll, JSON.stringify({ choices: ["a"] })]),
    ).rejects.toThrow(/slide_closed/);
  });

  it("encuesta: un voto por participante", async () => {
    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.poll]);
    await as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.poll, JSON.stringify({ choices: ["a"] })]);
    await expect(
      as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.poll, JSON.stringify({ choices: ["b"] })]),
    ).rejects.toThrow(/already_answered/);
    await expect(
      as(s2, "select submit_response($1,$2,$3)", [sessionId, slides.poll, JSON.stringify({ choices: ["a", "b"] })]),
    ).rejects.toThrow(/invalid_response/);
    await expect(
      as(s2, "select submit_response($1,$2,$3)", [sessionId, slides.poll, JSON.stringify({ choices: ["zzz"] })]),
    ).rejects.toThrow(/invalid_response/);
    // Un intruso no participante no puede votar
    const intruder = await createUser(true);
    await expect(
      as(intruder, "select submit_response($1,$2,$3)", [sessionId, slides.poll, JSON.stringify({ choices: ["a"] })]),
    ).rejects.toThrow(/not_a_participant/);
  });

  it("el estado del alumno oculta la respuesta correcta hasta revelar", async () => {
    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.quiz]);
    const [st] = await as<{ s: { slide: { correct: unknown; title: string } } }>(s1, "select participant_state($1) as s", [sessionId]);
    expect(st.s.slide.title).toContain("gas");
    expect(st.s.slide.correct).toBeNull();
  });

  it("quiz: puntos por acierto y rapidez, calculados en servidor", async () => {
    await as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.quiz, JSON.stringify({ choice: "a" })]);
    await as(s2, "select submit_response($1,$2,$3)", [sessionId, slides.quiz, JSON.stringify({ choice: "b" })]);
    const { rows } = await db.query(
      "select p.nickname, r.is_correct, r.points from responses r join participants p on p.id = r.participant_id where r.slide_id = $1 order by p.nickname",
      [slides.quiz],
    );
    expect(rows[0]).toMatchObject({ nickname: "Ana", is_correct: true });
    expect(rows[0].points).toBeGreaterThanOrEqual(950);
    expect(rows[1]).toMatchObject({ nickname: "Beto", is_correct: false, points: 0 });

    await as(teacher, "update sessions set show_results = true, slide_open = false where id = $1", [sessionId]);
    const [st] = await as<{ s: { slide: { correct: unknown }; my_response: { is_correct: boolean }; me: { rank: number } } }>(
      s1,
      "select participant_state($1) as s",
      [sessionId],
    );
    expect(st.s.slide.correct).toEqual(["a"]);
    expect(st.s.my_response.is_correct).toBe(true);
    expect(st.s.me.rank).toBe(1);
  });

  it("rechaza respuestas fuera de tiempo", async () => {
    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.truefalse]);
    await db.query("update sessions set slide_started_at = now() - interval '30 seconds' where id = $1", [sessionId]);
    await expect(
      as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.truefalse, JSON.stringify({ value: true })]),
    ).rejects.toThrow(/time_up/);
  });

  it("nube de palabras normaliza y limita palabras", async () => {
    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.wordcloud]);
    await expect(
      as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.wordcloud, JSON.stringify({ words: ["a", "b", "c"] })]),
    ).rejects.toThrow(/invalid_response/);
    await as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.wordcloud, JSON.stringify({ words: ["  Luz ", "AGUA"] })]);
    const { rows } = await db.query("select value from responses where slide_id = $1", [slides.wordcloud]);
    expect(rows[0].value).toEqual({ words: ["luz", "agua"] });
  });

  it("escala y ranking validan rangos y permutaciones", async () => {
    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.scale]);
    await expect(as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.scale, JSON.stringify({ value: 9 })])).rejects.toThrow(
      /invalid_response/,
    );
    await as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.scale, JSON.stringify({ value: 4 })]);

    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.ranking]);
    await expect(
      as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.ranking, JSON.stringify({ order: ["a", "a", "b"] })]),
    ).rejects.toThrow(/invalid_response/);
    await as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.ranking, JSON.stringify({ order: ["c", "a", "b"] })]);
  });

  it("preguntas anónimas: límite por persona y un voto por pregunta", async () => {
    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.qa]);
    await as(s1, "select submit_question($1,$2,'¿Y de noche?')", [sessionId, slides.qa]);
    await as(s1, "select submit_question($1,$2,'¿Y los hongos?')", [sessionId, slides.qa]);
    await expect(as(s1, "select submit_question($1,$2,'tercera')", [sessionId, slides.qa])).rejects.toThrow(/limit_reached/);
    const [q] = await as<{ id: string }>(s2, "select id from qa_questions order by created_at limit 1");
    await as(s2, "select upvote_question($1)", [q.id]);
    await expect(as(s2, "select upvote_question($1)", [q.id])).rejects.toThrow(/already_voted/);
    const { rows } = await db.query("select upvotes from qa_questions where id = $1", [q.id]);
    expect(rows[0].upvotes).toBe(1);
  });

  it("el alumno sólo ve sus propias respuestas; el anfitrión ve todas", async () => {
    const mine = await as(s2, "select * from responses");
    expect(mine.every((r) => (r as { participant_id: string }).participant_id)).toBe(true);
    expect(mine).toHaveLength(1); // Beto sólo respondió el quiz
    const all = await as(teacher, "select * from responses where session_id = $1", [sessionId]);
    expect(all.length).toBeGreaterThan(mine.length);
    expect(await as(other, "select * from responses where session_id = $1", [sessionId])).toHaveLength(0);
  });

  it("el alumno no puede alterar su puntuación ni la sesión", async () => {
    expect(await as(s1, "update participants set score = 999999 returning id")).toHaveLength(0);
    expect(await as(s1, "update sessions set status = 'ended' returning id")).toHaveLength(0);
    await expect(as(s1, "insert into responses (session_id, slide_id, participant_id, value) values ($1,$2,$3,'{}')", [
      sessionId,
      slides.open,
      randomUUID(),
    ])).rejects.toThrow(/row-level security/);
  });

  it("reiniciar actividad recalcula puntajes y sólo lo hace el anfitrión", async () => {
    await expect(as(s1, "select reset_slide($1,$2)", [sessionId, slides.quiz])).rejects.toThrow(/forbidden/);
    const before = await db.query("select score from participants where session_id = $1 and nickname = 'Ana'", [sessionId]);
    expect(before.rows[0].score).toBeGreaterThan(0);
    await as(teacher, "select reset_slide($1,$2)", [sessionId, slides.quiz]);
    const after = await db.query("select score from participants where session_id = $1 and nickname = 'Ana'", [sessionId]);
    expect(after.rows[0].score).toBe(0);
    const { rows } = await db.query("select count(*)::int n from responses where slide_id = $1", [slides.quiz]);
    expect(rows[0].n).toBe(0);
    // Volver a dar puntos a Ana para la prueba de clasificación
    await as(teacher, "select go_to_slide($1,$2)", [sessionId, slides.quiz]);
    await as(s1, "select submit_response($1,$2,$3)", [sessionId, slides.quiz, JSON.stringify({ choice: "a" })]);
  });

  it("clasificación ordenada y bloqueo de sala", async () => {
    const lb = await as<{ nickname: string; rank: string }>(s2, "select * from leaderboard($1, 10)", [sessionId]);
    expect(lb[0].nickname).toBe("Ana");
    await as(teacher, "update sessions set locked = true where id = $1", [sessionId]);
    const late = await createUser(true);
    await expect(as(late, "select join_session($1, 'Tarde')", [pin])).rejects.toThrow(/session_locked/);
  });

  it("presentaciones reutilizables: duplicar y nueva sesión con nuevo PIN", async () => {
    const [d] = await as<{ id: string }>(teacher, "select duplicate_presentation($1) as id", [presentationId]);
    const { rows } = await db.query("select count(*)::int n from slides where presentation_id = $1", [d.id]);
    expect(rows[0].n).toBe(8);
    await as(teacher, "update sessions set status = 'ended', ended_at = now() where id = $1", [sessionId]);
    const [row] = await as<{ s: { pin: string } }>(teacher, "select to_jsonb(start_session($1)) as s", [presentationId]);
    expect(row.s.pin).toMatch(/^\d{6}$/);
    await expect(as(s1, "select join_session($1, 'Ana')", [pin === row.s.pin ? "999999x" : pin])).rejects.toThrow();
  });

  it("perfil: el docente no puede auto-asignarse admin", async () => {
    await expect(as(teacher, "update profiles set role = 'admin' where id = $1", [teacher.id])).rejects.toThrow(/permission denied/);
  });
});
