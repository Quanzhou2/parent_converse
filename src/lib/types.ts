// Shared TypeScript types. Mirrors the Supabase schema in supabase/migrations/00001_init.sql.

export type Relation =
  | "mother"
  | "father"
  | "paternal_grandmother"
  | "paternal_grandfather"
  | "maternal_grandmother"
  | "maternal_grandfather"
  | "stepparent"
  | "other";

export type ProfessionCategory =
  | "state_sector"
  | "private"
  | "self_employed"
  | "farmer"
  | "retired"
  | "homemaker"
  | "other";

export type MessageRole = "user" | "parent" | "system";

export type SessionStatus = "in_progress" | "ended" | "abandoned";

// The 12-question onboarding payload.
export interface OnboardingAnswers {
  q1_relation: Relation;
  q1_relation_other?: string; // free text when relation === "other"
  q1_parent_label: string; // what the user calls them, e.g. "妈", "爸", "奶奶"
  q2_age: number;
  q3_province: string;
  q3_city?: string;
  q4_profession_text: string;
  q4_profession_category: ProfessionCategory;
  q5_personality: [string, string, string]; // three separate sentences
  q6_pride: string;
  q7_worry: string;
  q8_triggers: string;
  q9_care_style: string;
  q10_signature_phrase: string;
  q11_want_to_say: string;
  q12_fear: string;
}

export interface ParentPersona {
  id: string;
  anon_id: string;
  name: string;
  relation: Relation;
  age: number;
  region: string;
  profession_category: ProfessionCategory;
  onboarding_answers: OnboardingAnswers;
  generated_summary: string;
  system_prompt_cache: string;
  created_at: string;
  updated_at: string;
}

export interface Session {
  id: string;
  anon_id: string;
  parent_persona_id: string;
  topic: string;
  user_fear: string;
  started_at: string;
  ended_at: string | null;
  status: SessionStatus;
  turn_count: number;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
  metadata: {
    explanation?: string;
    crisis?: boolean;
    [k: string]: unknown;
  };
}

export interface FeedbackReport {
  id: string;
  session_id: string;
  overall_assessment: string;
  what_worked: Array<{ quote: string; commentary: string }>;
  what_to_try: Array<{ quote: string; commentary: string; alternatives: string[] }>;
  relationship_insight: string;
  next_suggestions: string[];
  observation: string | null;
  full_markdown: string;
  created_at: string;
}
