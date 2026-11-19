-- =============================================================================
-- Nuvemeter (por Nuvora) — esquema inicial
-- Plataforma de interacción educativa en tiempo real.
--
-- Principios:
--   * Los estudiantes NO se registran: usan sesiones anónimas de Supabase Auth
--     (auth.signInAnonymously) y se unen con un PIN de 6 dígitos.
--   * Toda escritura de estudiantes pasa por funciones SECURITY DEFINER que
--     validan estado de la sesión, tiempo, forma de la respuesta y calculan
--     los puntos en el servidor (no se confía en el cliente).
--   * Las respuestas correctas nunca se exponen a los participantes: la tabla
--     `slides` sólo es legible por el dueño; los alumnos reciben una versión
--     saneada vía `participant_state()`.
--   * Un voto por participante por actividad (restricción UNIQUE).
-- =============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tipos
-- ----------------------------------------------------------------------------
create type public.slide_type as enum (
  'poll',       -- encuesta de opción múltiple
  'wordcloud',  -- nube de palabras
  'quiz',       -- cuestionario con puntuación
  'open',       -- pregunta abierta
  'truefalse',  -- verdadero o falso
  'scale',      -- escala de opinión
  'ranking',    -- ordenar opciones (ranking)
  'qa'          -- preguntas anónimas de la audiencia (con votos)
);

create type public.session_status as enum ('lobby', 'live', 'ended');
create type public.user_role as enum ('teacher', 'admin');

-- ----------------------------------------------------------------------------
-- Helpers de identidad
-- ----------------------------------------------------------------------------
-- Usuario autenticado con cuenta real (no anónimo) => puede crear contenido.
create or replace function public.is_teacher()
returns boolean
language sql stable
as $$
  select auth.uid() is not null
     and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false;
$$;

-- ----------------------------------------------------------------------------
-- Perfiles (sólo usuarios no anónimos)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) <= 80),
  role          public.user_role not null default 'teacher',
  created_at    timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if coalesce(new.is_anonymous, false) = false then
    insert into public.profiles (id, display_name)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Presentaciones (reutilizables) y diapositivas/actividades
-- ----------------------------------------------------------------------------
create table public.presentations (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 200),
  description  text check (char_length(description) <= 2000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index presentations_owner_idx on public.presentations (owner_id, updated_at desc);

create table public.slides (
  id               uuid primary key default gen_random_uuid(),
  presentation_id  uuid not null references public.presentations (id) on delete cascade,
  position         integer not null default 0,
  type             public.slide_type not null,
  title            text not null default '' check (char_length(title) <= 500),
  -- [{ "id": "a", "label": "Opción" }]
  options          jsonb not null default '[]'::jsonb,
  -- quiz: ["a"]   truefalse: true|false   (nunca se envía a participantes)
  correct          jsonb,
  -- { time_limit, points, anonymous, multiple, max_words, scale_min, scale_max,
  --   min_label, max_label, max_per_user }
  settings         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint options_is_array check (jsonb_typeof(options) = 'array')
);
create index slides_presentation_idx on public.slides (presentation_id, position);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger presentations_touch before update on public.presentations
  for each row execute function public.touch_updated_at();
create trigger slides_touch before update on public.slides
  for each row execute function public.touch_updated_at();

-- Tocar la presentación cuando cambia una diapositiva (para ordenar el panel).
create or replace function public.touch_presentation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.presentations set updated_at = now()
   where id = coalesce(new.presentation_id, old.presentation_id);
  return null;
end;
$$;
create trigger slides_touch_presentation after insert or update or delete on public.slides
  for each row execute function public.touch_presentation();

-- ----------------------------------------------------------------------------
-- Sesiones en vivo
-- ----------------------------------------------------------------------------
create table public.sessions (
  id                uuid primary key default gen_random_uuid(),
  presentation_id   uuid not null references public.presentations (id) on delete cascade,
  host_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- text (no char(6)): Realtime trunca bpchar al primer carácter en los payloads.
  pin               text not null check (pin ~ '^[0-9]{6}$'),
  status            public.session_status not null default 'lobby',
  current_slide_id  uuid references public.slides (id) on delete set null,
  slide_open        boolean not null default false,   -- acepta respuestas
  show_results      boolean not null default false,   -- resultados visibles (proyección/alumnos)
  show_leaderboard  boolean not null default false,
  slide_started_at  timestamptz,
  locked            boolean not null default false,   -- no se admiten nuevos participantes
  created_at        timestamptz not null default now(),
  ended_at          timestamptz
);
-- El PIN sólo debe ser único entre sesiones no finalizadas (se reutilizan).
create unique index sessions_active_pin_idx on public.sessions (pin) where status <> 'ended';
create index sessions_presentation_idx on public.sessions (presentation_id, created_at desc);

create table public.participants (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 30),
  score       integer not null default 0,
  joined_at   timestamptz not null default now(),
  unique (session_id, user_id)
);
create index participants_session_idx on public.participants (session_id, score desc);

create table public.responses (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references public.sessions (id) on delete cascade,
  slide_id        uuid not null references public.slides (id) on delete cascade,
  participant_id  uuid not null references public.participants (id) on delete cascade,
  value           jsonb not null,
  is_correct      boolean,
  points          integer not null default 0,
  response_ms     integer,
  created_at      timestamptz not null default now(),
  -- Protección contra votos duplicados.
  unique (session_id, slide_id, participant_id)
);
create index responses_session_slide_idx on public.responses (session_id, slide_id);

-- Preguntas anónimas de la audiencia (tipo 'qa').
create table public.qa_questions (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references public.sessions (id) on delete cascade,
  slide_id        uuid not null references public.slides (id) on delete cascade,
  participant_id  uuid not null references public.participants (id) on delete cascade,
  text            text not null check (char_length(text) between 1 and 280),
  upvotes         integer not null default 0,
  answered        boolean not null default false,
  hidden          boolean not null default false,
  created_at      timestamptz not null default now()
);
create index qa_session_slide_idx on public.qa_questions (session_id, slide_id);

create table public.qa_votes (
  question_id     uuid not null references public.qa_questions (id) on delete cascade,
  participant_id  uuid not null references public.participants (id) on delete cascade,
  primary key (question_id, participant_id)
);

-- ----------------------------------------------------------------------------
-- Funciones auxiliares de pertenencia (SECURITY DEFINER evita recursión RLS)
-- ----------------------------------------------------------------------------
create or replace function public.owns_presentation(p_presentation_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.presentations
                  where id = p_presentation_id and owner_id = auth.uid());
$$;

create or replace function public.hosts_session(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sessions
                  where id = p_session_id and host_id = auth.uid());
$$;

create or replace function public.participates_in(p_session_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.participants
                  where session_id = p_session_id and user_id = auth.uid());
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.presentations enable row level security;
alter table public.slides        enable row level security;
alter table public.sessions      enable row level security;
alter table public.participants  enable row level security;
alter table public.responses     enable row level security;
alter table public.qa_questions  enable row level security;
alter table public.qa_votes      enable row level security;

-- profiles
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
-- El rol sólo lo cambia un admin (vía SQL / panel de Supabase).
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

-- presentations
create policy presentations_select on public.presentations for select
  using (owner_id = auth.uid() or public.is_admin());
create policy presentations_insert on public.presentations for insert
  with check (public.is_teacher() and owner_id = auth.uid());
create policy presentations_update on public.presentations for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy presentations_delete on public.presentations for delete
  using (owner_id = auth.uid());

-- slides (sólo el dueño; los alumnos usan participant_state())
create policy slides_select on public.slides for select
  using (public.owns_presentation(presentation_id) or public.is_admin());
create policy slides_insert on public.slides for insert
  with check (public.owns_presentation(presentation_id));
create policy slides_update on public.slides for update
  using (public.owns_presentation(presentation_id))
  with check (public.owns_presentation(presentation_id));
create policy slides_delete on public.slides for delete
  using (public.owns_presentation(presentation_id));

-- sessions: el anfitrión controla; los participantes sólo leen (para Realtime).
create policy sessions_select on public.sessions for select
  using (host_id = auth.uid() or public.participates_in(id) or public.is_admin());
create policy sessions_update on public.sessions for update
  using (host_id = auth.uid()) with check (host_id = auth.uid());
create policy sessions_delete on public.sessions for delete
  using (host_id = auth.uid());
-- Inserción sólo vía start_session().

-- participants
create policy participants_select on public.participants for select
  using (user_id = auth.uid() or public.hosts_session(session_id) or public.is_admin());
create policy participants_delete on public.participants for delete
  using (public.hosts_session(session_id));  -- expulsar

-- responses
create policy responses_select on public.responses for select
  using (
    public.hosts_session(session_id)
    or public.is_admin()
    or exists (select 1 from public.participants p
                where p.id = participant_id and p.user_id = auth.uid())
  );
create policy responses_delete on public.responses for delete
  using (public.hosts_session(session_id));  -- reiniciar resultados

-- qa_questions
create policy qa_select on public.qa_questions for select
  using (
    public.hosts_session(session_id)
    or (hidden = false and public.participates_in(session_id))
  );
create policy qa_update on public.qa_questions for update
  using (public.hosts_session(session_id)) with check (public.hosts_session(session_id));
create policy qa_delete on public.qa_questions for delete
  using (public.hosts_session(session_id));

-- qa_votes: cada uno ve sus votos.
create policy qa_votes_select on public.qa_votes for select
  using (exists (select 1 from public.participants p
                  where p.id = participant_id and p.user_id = auth.uid()));

-- ----------------------------------------------------------------------------
-- RPC: anfitrión
-- ----------------------------------------------------------------------------
create or replace function public.generate_pin()
returns text
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_pin text;
  i int := 0;
begin
  loop
    v_pin := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.sessions where pin = v_pin and status <> 'ended');
    i := i + 1;
    if i > 50 then raise exception 'no_pin_available'; end if;
  end loop;
  return v_pin;
end;
$$;

-- Crea una nueva sesión en vivo para una presentación (las presentaciones son
-- reutilizables: cada ejecución es una sesión con su propio PIN y resultados).
create or replace function public.start_session(p_presentation_id uuid)
returns public.sessions
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_first uuid;
begin
  if not public.is_teacher() or not public.owns_presentation(p_presentation_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select id into v_first from public.slides
   where presentation_id = p_presentation_id
   order by position, created_at limit 1;

  if v_first is null then
    raise exception 'empty_presentation' using errcode = '22023';
  end if;

  insert into public.sessions (presentation_id, host_id, pin, current_slide_id)
  values (p_presentation_id, auth.uid(), public.generate_pin(), v_first)
  returning * into v_session;

  return v_session;
end;
$$;

-- Avanza a una diapositiva: la abre para respuestas y reinicia el temporizador.
create or replace function public.go_to_slide(p_session_id uuid, p_slide_id uuid)
returns public.sessions
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_session public.sessions;
begin
  if not public.hosts_session(p_session_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.slides s join public.sessions se on se.presentation_id = s.presentation_id
     where s.id = p_slide_id and se.id = p_session_id
  ) then
    raise exception 'slide_not_in_presentation' using errcode = '22023';
  end if;

  update public.sessions
     set current_slide_id = p_slide_id,
         status = case when status = 'ended' then status else 'live' end,
         slide_open = true,
         -- Actividades sin puntuación muestran resultados en vivo; quiz y V/F
         -- los ocultan hasta que el docente los revele.
         show_results = (select type not in ('quiz', 'truefalse') from public.slides where id = p_slide_id),
         show_leaderboard = false,
         slide_started_at = now()
   where id = p_session_id
   returning * into v_session;
  return v_session;
end;
$$;

create or replace function public.duplicate_presentation(p_presentation_id uuid)
returns uuid
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_new uuid;
begin
  if not public.owns_presentation(p_presentation_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.presentations (owner_id, title, description)
  select owner_id, left(title || ' (copia)', 200), description
    from public.presentations where id = p_presentation_id
  returning id into v_new;

  insert into public.slides (presentation_id, position, type, title, options, correct, settings)
  select v_new, position, type, title, options, correct, settings
    from public.slides where presentation_id = p_presentation_id;
  return v_new;
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC: participantes
-- ----------------------------------------------------------------------------
create or replace function public.join_session(p_pin text, p_nickname text)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_participant public.participants;
  v_nick text := btrim(coalesce(p_nickname, ''));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if char_length(v_nick) = 0 then v_nick := 'Invitado'; end if;
  v_nick := left(v_nick, 30);

  select * into v_session from public.sessions
   where pin = btrim(p_pin) and status <> 'ended'
   limit 1;
  if v_session.id is null then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;

  select * into v_participant from public.participants
   where session_id = v_session.id and user_id = auth.uid();

  if v_participant.id is null then
    if v_session.locked then
      raise exception 'session_locked' using errcode = '42501';
    end if;
    insert into public.participants (session_id, user_id, nickname)
    values (v_session.id, auth.uid(), v_nick)
    returning * into v_participant;
  end if;

  return jsonb_build_object('session_id', v_session.id, 'participant_id', v_participant.id,
                            'nickname', v_participant.nickname);
end;
$$;

-- Validación de forma de respuesta según el tipo de actividad.
create or replace function public.validate_response(p_slide public.slides, p_value jsonb)
returns boolean
language plpgsql immutable
as $$
declare
  v_ids jsonb := coalesce((select jsonb_agg(o -> 'id') from jsonb_array_elements(p_slide.options) o), '[]'::jsonb);
  v_min int := coalesce((p_slide.settings ->> 'scale_min')::int, 1);
  v_max int := coalesce((p_slide.settings ->> 'scale_max')::int, 5);
  v_max_words int := coalesce((p_slide.settings ->> 'max_words')::int, 3);
  v_n int;
begin
  if p_value is null or jsonb_typeof(p_value) <> 'object' then return false; end if;

  case p_slide.type
    when 'poll' then
      if jsonb_typeof(p_value -> 'choices') <> 'array' then return false; end if;
      v_n := jsonb_array_length(p_value -> 'choices');
      if v_n < 1 then return false; end if;
      if v_n > 1 and coalesce((p_slide.settings ->> 'multiple')::boolean, false) = false then return false; end if;
      return not exists (select 1 from jsonb_array_elements(p_value -> 'choices') c where not (v_ids @> jsonb_build_array(c)))
         and v_n = (select count(distinct c) from jsonb_array_elements(p_value -> 'choices') c);
    when 'quiz' then
      return jsonb_typeof(p_value -> 'choice') = 'string' and v_ids @> jsonb_build_array(p_value -> 'choice');
    when 'truefalse' then
      return jsonb_typeof(p_value -> 'value') = 'boolean';
    when 'scale' then
      return jsonb_typeof(p_value -> 'value') = 'number'
         and (p_value ->> 'value')::numeric = floor((p_value ->> 'value')::numeric)
         and (p_value ->> 'value')::int between v_min and v_max;
    when 'wordcloud' then
      if jsonb_typeof(p_value -> 'words') <> 'array' then return false; end if;
      v_n := jsonb_array_length(p_value -> 'words');
      return v_n between 1 and v_max_words
         and not exists (select 1 from jsonb_array_elements(p_value -> 'words') w
                          where jsonb_typeof(w) <> 'string'
                             or char_length(btrim(w #>> '{}')) not between 1 and 25);
    when 'open' then
      return jsonb_typeof(p_value -> 'text') = 'string'
         and char_length(btrim(p_value ->> 'text')) between 1 and 500;
    when 'ranking' then
      if jsonb_typeof(p_value -> 'order') <> 'array' then return false; end if;
      -- Debe ser una permutación exacta de las opciones.
      return jsonb_array_length(p_value -> 'order') = jsonb_array_length(v_ids)
         and (p_value -> 'order') @> v_ids and v_ids @> (p_value -> 'order');
    else
      return false;  -- 'qa' usa submit_question()
  end case;
end;
$$;

-- Puntuación: respuestas correctas valen entre 50 % y 100 % de los puntos
-- base según la rapidez (lineal en el tiempo límite).
create or replace function public.compute_points(p_base int, p_elapsed_ms int, p_limit_s int)
returns int language sql immutable as $$
  select case
    when p_limit_s is null or p_limit_s <= 0 then p_base
    else greatest(round(p_base * 0.5)::int,
                  round(p_base * (1 - 0.5 * least(1.0, greatest(0, p_elapsed_ms)::numeric / (p_limit_s * 1000))))::int)
  end;
$$;

create or replace function public.submit_response(p_session_id uuid, p_slide_id uuid, p_value jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_slide public.slides;
  v_participant public.participants;
  v_elapsed_ms int;
  v_limit int;
  v_correct boolean;
  v_points int := 0;
  v_value jsonb := p_value;
begin
  select * into v_participant from public.participants
   where session_id = p_session_id and user_id = auth.uid();
  if v_participant.id is null then
    raise exception 'not_a_participant' using errcode = '42501';
  end if;

  select * into v_session from public.sessions where id = p_session_id;
  if v_session.status <> 'live' or v_session.current_slide_id is distinct from p_slide_id
     or not v_session.slide_open then
    raise exception 'slide_closed' using errcode = '22023';
  end if;

  select * into v_slide from public.slides where id = p_slide_id;
  if v_slide.type = 'qa' then
    raise exception 'use_submit_question' using errcode = '22023';
  end if;

  v_elapsed_ms := greatest(0, (extract(epoch from (now() - v_session.slide_started_at)) * 1000)::int);
  v_limit := nullif((v_slide.settings ->> 'time_limit')::int, 0);
  -- 2 s de gracia por latencia de red.
  if v_limit is not null and v_elapsed_ms > (v_limit + 2) * 1000 then
    raise exception 'time_up' using errcode = '22023';
  end if;

  if not public.validate_response(v_slide, p_value) then
    raise exception 'invalid_response' using errcode = '22023';
  end if;

  -- Normalizar texto libre.
  if v_slide.type = 'wordcloud' then
    v_value := jsonb_build_object('words',
      (select jsonb_agg(lower(btrim(w #>> '{}'))) from jsonb_array_elements(p_value -> 'words') w));
  elsif v_slide.type = 'open' then
    v_value := jsonb_build_object('text', btrim(p_value ->> 'text'));
  end if;

  if v_slide.type = 'quiz' and v_slide.correct is not null then
    v_correct := v_slide.correct @> jsonb_build_array(p_value -> 'choice');
  elsif v_slide.type = 'truefalse' and v_slide.correct is not null then
    v_correct := v_slide.correct = (p_value -> 'value');
  end if;

  if v_correct then
    v_points := public.compute_points(coalesce((v_slide.settings ->> 'points')::int, 1000), v_elapsed_ms, v_limit);
  end if;

  begin
    insert into public.responses (session_id, slide_id, participant_id, value, is_correct, points, response_ms)
    values (p_session_id, p_slide_id, v_participant.id, v_value, v_correct, v_points, v_elapsed_ms);
  exception when unique_violation then
    raise exception 'already_answered' using errcode = '23505';
  end;

  if v_points > 0 then
    update public.participants set score = score + v_points where id = v_participant.id;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.submit_question(p_session_id uuid, p_slide_id uuid, p_text text)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_participant public.participants;
  v_slide public.slides;
  v_count int;
  v_max int;
  v_text text := btrim(coalesce(p_text, ''));
begin
  select * into v_participant from public.participants
   where session_id = p_session_id and user_id = auth.uid();
  if v_participant.id is null then
    raise exception 'not_a_participant' using errcode = '42501';
  end if;
  select * into v_session from public.sessions where id = p_session_id;
  select * into v_slide from public.slides where id = p_slide_id;
  if v_session.status <> 'live' or v_session.current_slide_id is distinct from p_slide_id
     or not v_session.slide_open or v_slide.type <> 'qa' then
    raise exception 'slide_closed' using errcode = '22023';
  end if;
  if char_length(v_text) not between 1 and 280 then
    raise exception 'invalid_response' using errcode = '22023';
  end if;

  v_max := coalesce((v_slide.settings ->> 'max_per_user')::int, 3);
  select count(*) into v_count from public.qa_questions
   where slide_id = p_slide_id and session_id = p_session_id and participant_id = v_participant.id;
  if v_count >= v_max then
    raise exception 'limit_reached' using errcode = '22023';
  end if;

  insert into public.qa_questions (session_id, slide_id, participant_id, text)
  values (p_session_id, p_slide_id, v_participant.id, v_text);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.upvote_question(p_question_id uuid)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_q public.qa_questions;
  v_participant uuid;
begin
  select * into v_q from public.qa_questions where id = p_question_id and hidden = false;
  if v_q.id is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  select id into v_participant from public.participants
   where session_id = v_q.session_id and user_id = auth.uid();
  if v_participant is null then raise exception 'not_a_participant' using errcode = '42501'; end if;

  begin
    insert into public.qa_votes (question_id, participant_id) values (p_question_id, v_participant);
  exception when unique_violation then
    raise exception 'already_voted' using errcode = '23505';
  end;
  update public.qa_questions set upvotes = upvotes + 1 where id = p_question_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- Reinicia una actividad en la sesión (borra respuestas/preguntas y recalcula puntajes).
create or replace function public.reset_slide(p_session_id uuid, p_slide_id uuid)
returns void
language plpgsql volatile security definer set search_path = public
as $$
begin
  if not public.hosts_session(p_session_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.responses where session_id = p_session_id and slide_id = p_slide_id;
  delete from public.qa_questions where session_id = p_session_id and slide_id = p_slide_id;
  update public.participants p
     set score = coalesce((select sum(r.points) from public.responses r where r.participant_id = p.id), 0)
   where p.session_id = p_session_id;
  update public.sessions set slide_started_at = now(), slide_open = true
   where id = p_session_id and current_slide_id = p_slide_id;
end;
$$;

-- Clasificación (anfitrión y participantes de la sesión).
create or replace function public.leaderboard(p_session_id uuid, p_limit int default 10)
returns table (participant_id uuid, nickname text, score int, rank bigint)
language sql stable security definer set search_path = public
as $$
  select p.id, p.nickname, p.score, rank() over (order by p.score desc)
    from public.participants p
   where p.session_id = p_session_id
     and (public.hosts_session(p_session_id) or public.participates_in(p_session_id))
   order by p.score desc, p.joined_at
   limit greatest(1, least(p_limit, 100));
$$;

-- Estado saneado para el estudiante: nunca incluye `correct` salvo al revelar.
create or replace function public.participant_state(p_session_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_participant public.participants;
  v_slide public.slides;
  v_resp public.responses;
  v_rank bigint;
  v_total int;
  v_slide_json jsonb;
  v_count int;
begin
  select * into v_participant from public.participants
   where session_id = p_session_id and user_id = auth.uid();
  if v_participant.id is null then
    raise exception 'not_a_participant' using errcode = '42501';
  end if;
  select * into v_session from public.sessions where id = p_session_id;

  if v_session.current_slide_id is not null and v_session.status = 'live' then
    select * into v_slide from public.slides where id = v_session.current_slide_id;
    v_slide_json := jsonb_build_object(
      'id', v_slide.id,
      'type', v_slide.type,
      'title', v_slide.title,
      'options', v_slide.options,
      'settings', v_slide.settings - 'notes',
      'correct', case when v_session.show_results then v_slide.correct else null end
    );
    select * into v_resp from public.responses
     where session_id = p_session_id and slide_id = v_slide.id and participant_id = v_participant.id;
    if v_slide.type = 'qa' then
      select count(*) into v_count from public.qa_questions
       where session_id = p_session_id and slide_id = v_slide.id and participant_id = v_participant.id;
    end if;
  end if;

  select r.rank, r.total into v_rank, v_total from (
    select id, rank() over (order by score desc) as rank, count(*) over () as total
      from public.participants where session_id = p_session_id
  ) r where r.id = v_participant.id;

  return jsonb_build_object(
    'session', jsonb_build_object(
      'id', v_session.id, 'status', v_session.status, 'pin', v_session.pin,
      'slide_open', v_session.slide_open, 'show_results', v_session.show_results,
      'show_leaderboard', v_session.show_leaderboard,
      'slide_started_at', v_session.slide_started_at, 'server_now', now()
    ),
    'slide', v_slide_json,
    'me', jsonb_build_object(
      'participant_id', v_participant.id, 'nickname', v_participant.nickname,
      'score', v_participant.score, 'rank', v_rank, 'total', v_total
    ),
    'my_response', case when v_resp.id is null then null else jsonb_build_object(
      'value', v_resp.value,
      'is_correct', case when v_session.show_results then v_resp.is_correct else null end,
      'points', case when v_session.show_results then v_resp.points else null end
    ) end,
    'my_questions', coalesce(v_count, 0)
  );
end;
$$;

-- Bloquear ejecución anónima de funciones sensibles; conceder lo necesario.
revoke execute on function public.generate_pin() from public, anon, authenticated;
revoke execute on function public.validate_response(public.slides, jsonb) from public, anon;
grant execute on function public.start_session(uuid) to authenticated;
grant execute on function public.go_to_slide(uuid, uuid) to authenticated;
grant execute on function public.reset_slide(uuid, uuid) to authenticated;
grant execute on function public.duplicate_presentation(uuid) to authenticated;
grant execute on function public.join_session(text, text) to authenticated;
grant execute on function public.submit_response(uuid, uuid, jsonb) to authenticated;
grant execute on function public.submit_question(uuid, uuid, text) to authenticated;
grant execute on function public.upvote_question(uuid) to authenticated;
grant execute on function public.leaderboard(uuid, int) to authenticated;
grant execute on function public.participant_state(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- Realtime
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.sessions, public.participants,
      public.responses, public.qa_questions;
  end if;
end $$;
