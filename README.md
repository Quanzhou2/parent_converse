# 间隔 / Jiàngé

AI-powered parent conversation simulator for Chinese youth rehearsing hard conversations.

## Setup

### 1. Install dependencies

```bash
pnpm install
```

(Or `npm install` / `yarn install` if you prefer.)

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in:

- `ANTHROPIC_API_KEY` — from console.anthropic.com
- `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` + `SUPABASE_SERVICE_ROLE_KEY` — from your Supabase project's API settings

### 3. Run the database migration

Open your Supabase project → SQL Editor → paste the contents of `supabase/migrations/00001_init.sql` → run.

Alternatively, if you have the Supabase CLI:

```bash
supabase db push
```

### 4. Start the dev server

```bash
pnpm dev
```

Visit http://localhost:3000.

## Walk the happy path

1. `/` → click "开始"
2. Complete the 12 onboarding questions
3. Review the generated persona summary — edit if needed
4. Enter the chat, send a message, see a streaming parent response
5. Click "为什么这么说?" on any parent message for an explanation
6. End the session to see the feedback report

## Project layout

```
src/
  app/
    page.tsx                    Landing
    onboarding/                 13-screen onboarding flow
    chat/[sessionId]/           Conversation + end-of-session feedback
    api/                        Server routes (Claude + Supabase)
  components/
    ui/                         Primitives (shadcn-style)
    onboarding/                 Onboarding-specific components
    chat/                       Chat-specific components
    feedback/                   Feedback report
  lib/
    claude.ts                   Anthropic client
    supabase/                   DB clients
    prompts/                    System prompts (persona, explain, feedback, summary)
    data/                       Static data (provinces)
supabase/migrations/            Schema SQL
```

## What's intentionally not in this MVP

- Auth (single implicit user via localStorage UUID)
- Billing / paywall
- Dashboard / session history browse
- Rewind, voice mode, multi-persona management
- RAG / longitudinal memory across sessions
- i18n (zh-CN only for now)

See `../jiange/PRD.md` for the full product spec.
