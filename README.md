# PaheliPrep

PaheliPrep turns study notes into a personal learning workspace. Upload or paste notes, review extracted concepts with AI-generated explanations, practise with adaptive puzzles, and ask the Study Companion for help at any point.

## Features

- **Study library:** Browse your uploaded note sets, see their processing status and page count, open extracted topics and concepts, or delete a note set and its related study data.
- **Flexible note input:** Upload PDF, Markdown (`.md`), or plain text (`.txt`) files up to 10 MB, or paste notes directly. Text input must contain at least 40 characters; extracted or pasted text is limited to 100,000 characters.
- **Concept extraction:** Uploaded notes are divided into study material and sent to the configured AI provider to extract topics and concepts, summaries, key points, and source context.
- **Learn mode:** Read generated explanations in Intuitive, Deep Dive, or Analogy styles. Markdown headings, lists, emphasis, inline code, and code blocks are rendered as a formatted preview.
- **Practice challenges:** Generate multiple choice, fill in the blank, order the steps, match pairs, and spot the bug puzzles. Answers are graded on the server so answer keys are not sent to the browser. Puzzle generation uses a notes-based multiple-choice fallback when the AI provider is unavailable or rate limited.
- **Adaptive practice:** Challenge results update topic difficulty and mastery data. The Progress page shows average mastery, concepts practised, and reviews due.
- **AI Study Companion:** Ask questions or use quick actions for hints, simpler explanations, examples, rules, and recaps. In a challenge, the companion can also use the active concept and the learner’s last attempt.
- **Appearance and data controls:** Choose Light, Dark, or Aurora themes; export account data as JSON; or delete all account data from Settings.
- **Responsive interface:** The app uses a navigation sidebar on larger screens and a bottom navigation bar on small screens.

## Main pages

| Page                                        | What you can do                                   |
| ------------------------------------------- | ------------------------------------------------- |
| `/`                                         | Upload a note file or paste notes                 |
| `/study`                                    | View and manage the study library                 |
| `/study/[documentId]`                       | Browse extracted topics and concepts              |
| `/study/[documentId]/[conceptId]`           | Read a concept explanation and key points         |
| `/study/[documentId]/[conceptId]/challenge` | Practise the concept with a puzzle and companion  |
| `/progress`                                 | Review mastery and spaced-repetition status       |
| `/settings`                                 | Change theme, export data, or delete account data |

## Tech stack

- Next.js 16 App Router and React 19
- TypeScript and Tailwind CSS 4
- Supabase Auth, Postgres, Row Level Security, and Realtime upload job updates
- Configurable AI providers: Gemini, OpenAI, Anthropic, or OpenRouter
- Zod validation and Vitest test suite

## Getting started

### Requirements

- Node.js compatible with the installed Next.js version
- A Supabase project with anonymous sign-in enabled
- An API key for one supported AI provider

### Configure environment variables

Create `.env.local` in the project root. Use API keys here, not a Postgres connection string:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_SIDE_SECRET_OR_SERVICE_ROLE_KEY
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=YOUR_OPENROUTER_API_KEY
OPENROUTER_MODEL=YOUR_OPENROUTER_MODEL_ID
```

`AI_PROVIDER` accepts `gemini`, `openai`, `anthropic`, or `openrouter`. Add the matching server key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `OPENROUTER_API_KEY`). The OpenRouter model setting is only needed when using OpenRouter. `NEXT_PUBLIC_APP_URL` is optional.

The Supabase URL and public key identify the project for browser and user-scoped access. `SUPABASE_SERVICE_ROLE_KEY` is server-only and is used to access puzzle answer keys. Never expose it in a `NEXT_PUBLIC_` variable or commit `.env.local`.

### Set up the database

Apply the SQL migrations in `supabase/migrations/` to the same Supabase project configured above, in timestamp order. The initial migration creates the tables and RLS policies. The later migration grants the server `service_role` access to read and insert the private puzzle answer keys. The answer-key table intentionally has no user-facing RLS policies.

If the initial schema is already installed, still apply any newer migration that has not yet been run. In particular, `20261223010000_grant_service_role_puzzle_keys.sql` is required for puzzle generation and grading.

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Restart the dev server after changing `.env.local`.

## Available scripts

```bash
npm run dev          # Start the development server
npm run build        # Create a production build
npm run start        # Serve the production build
npm run lint         # Run ESLint
npm run typecheck    # Check TypeScript types
npm test             # Run the Vitest suite
npm run format:check # Check formatting with Prettier
```

## Data and AI notes

PaheliPrep creates an anonymous Supabase account when a visitor has no session. Rows are scoped to that account by Row Level Security. Uploaded text and selected concept context are sent to the configured AI provider for concept extraction, explanations, puzzles, or companion responses. Review that provider’s data handling terms before using sensitive material.

Puzzle answer keys are stored separately from puzzle content and are not returned by the puzzle-generation API. The service role key must be valid and have the permissions granted by the Supabase migration. AI provider rate limits can affect explanations and puzzle generation; when puzzle generation is rate limited or returns unusable data, the app attempts a simpler notes-based multiple-choice puzzle.
