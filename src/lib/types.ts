export const SLIDE_TYPES = ["poll", "wordcloud", "quiz", "open", "truefalse", "scale", "ranking", "qa"] as const;
export type SlideType = (typeof SLIDE_TYPES)[number];

export interface SlideOption {
  id: string;
  label: string;
}

export interface SlideSettings {
  time_limit?: number; // segundos; 0 / undefined = sin límite
  points?: number; // puntos base (quiz / V-F)
  anonymous?: boolean; // ocultar nombres en resultados
  multiple?: boolean; // encuesta con selección múltiple
  max_words?: number; // nube de palabras
  scale_min?: number;
  scale_max?: number;
  min_label?: string;
  max_label?: string;
  max_per_user?: number; // preguntas anónimas por persona
  notes?: string; // notas del docente (nunca se envían al alumno)
}

export type SlideCorrect = string[] | boolean | null;

export interface Slide {
  id: string;
  presentation_id: string;
  position: number;
  type: SlideType;
  title: string;
  options: SlideOption[];
  correct: SlideCorrect;
  settings: SlideSettings;
}

export interface Presentation {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export type SessionStatus = "lobby" | "live" | "ended";

export interface LiveSession {
  id: string;
  presentation_id: string;
  host_id: string;
  pin: string;
  status: SessionStatus;
  current_slide_id: string | null;
  slide_open: boolean;
  show_results: boolean;
  show_leaderboard: boolean;
  slide_started_at: string | null;
  locked: boolean;
  created_at: string;
  ended_at: string | null;
}

export interface Participant {
  id: string;
  session_id: string;
  user_id: string;
  nickname: string;
  score: number;
  joined_at: string;
}

export type ResponseValue =
  | { choices: string[] } // poll
  | { choice: string } // quiz
  | { value: boolean } // truefalse
  | { value: number } // scale
  | { words: string[] } // wordcloud
  | { text: string } // open
  | { order: string[] }; // ranking

export interface ResponseRow {
  id: string;
  session_id: string;
  slide_id: string;
  participant_id: string;
  value: ResponseValue;
  is_correct: boolean | null;
  points: number;
  response_ms: number | null;
  created_at: string;
}

export interface QAQuestion {
  id: string;
  session_id: string;
  slide_id: string;
  text: string;
  upvotes: number;
  answered: boolean;
  hidden: boolean;
  created_at: string;
}

export interface LeaderboardEntry {
  participant_id: string;
  nickname: string;
  score: number;
  rank: number;
}

/** Estado saneado que recibe el estudiante (participant_state RPC). */
export interface ParticipantState {
  session: {
    id: string;
    status: SessionStatus;
    pin: string;
    slide_open: boolean;
    show_results: boolean;
    show_leaderboard: boolean;
    slide_started_at: string | null;
    server_now: string;
  };
  slide: {
    id: string;
    type: SlideType;
    title: string;
    options: SlideOption[];
    settings: SlideSettings;
    correct: SlideCorrect;
  } | null;
  me: { participant_id: string; nickname: string; score: number; rank: number | null; total: number | null };
  my_response: { value: ResponseValue; is_correct: boolean | null; points: number | null } | null;
  my_questions: number;
}
