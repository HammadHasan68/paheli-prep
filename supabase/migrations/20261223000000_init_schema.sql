-- PaheliPrep initial schema, indexes, and Row Level Security (RLS) policies

create extension if not exists "pgcrypto";

-- 1. documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  text_hash text not null,
  status text not null default 'pending',
  page_count integer not null default 1,
  created_at timestamptz not null default now()
);

-- 2. topics
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0
);

-- 3. concepts
create table if not exists public.concepts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  title text not null,
  summary text not null,
  key_points jsonb not null default '[]'::jsonb,
  source_snippet text not null default '',
  difficulty integer not null default 1,
  prerequisites jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0
);

-- 4. explanations
create table if not exists public.explanations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concept_id uuid not null references public.concepts(id) on delete cascade,
  mode text not null,
  language text not null default 'en',
  content text not null,
  created_at timestamptz not null default now(),
  unique (concept_id, mode, language)
);

-- 5. puzzles
create table if not exists public.puzzles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concept_id uuid not null references public.concepts(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  level integer not null default 1,
  type text not null,
  payload jsonb not null,
  explanation text not null default '',
  created_at timestamptz not null default now()
);

-- 6. puzzle_keys (server-only, no client policy)
create table if not exists public.puzzle_keys (
  puzzle_id uuid primary key references public.puzzles(id) on delete cascade,
  answer_key jsonb not null,
  accepted_variants jsonb not null default '[]'::jsonb
);

-- 7. attempts
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  puzzle_id uuid not null references public.puzzles(id) on delete cascade,
  answer jsonb not null,
  verdict text not null,
  hints_used integer not null default 0,
  time_ms integer not null default 0,
  created_at timestamptz not null default now()
);

-- 8. mastery
create table if not exists public.mastery (
  user_id uuid not null references auth.users(id) on delete cascade,
  concept_id uuid not null references public.concepts(id) on delete cascade,
  score double precision not null default 0,
  ease_factor double precision not null default 2.5,
  interval_days integer not null default 0,
  next_review_at timestamptz not null default now(),
  streak integer not null default 0,
  primary key (user_id, concept_id)
);

-- 9. topic_levels
create table if not exists public.topic_levels (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  level integer not null default 1,
  recent_accuracy double precision not null default 0,
  primary key (user_id, topic_id)
);

-- 10. companion_messages
create table if not exists public.companion_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scope text not null,
  scope_id uuid not null,
  role text not null,
  content text not null,
  chip_id text,
  created_at timestamptz not null default now()
);

-- 11. settings
create table if not exists public.settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark',
  mode text not null default 'learn',
  language text not null default 'en'
);

-- 12. jobs (with Realtime enabled)
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  status text not null default 'queued',
  progress integer not null default 0,
  error text,
  created_at timestamptz not null default now()
);

-- 13. rate_limits
create table if not exists public.rate_limits (
  subject text not null,
  bucket text not null,
  count integer not null default 0,
  window_start timestamptz not null default now(),
  primary key (subject, bucket)
);

-- Indexes
create index if not exists idx_topics_user_document on public.topics (user_id, document_id);
create index if not exists idx_concepts_user_document on public.concepts (user_id, document_id);
create index if not exists idx_mastery_user_next_review on public.mastery (user_id, next_review_at);
create index if not exists idx_explanations_concept_mode_lang on public.explanations (concept_id, mode, language);

-- Enable Realtime on jobs
alter publication supabase_realtime add table public.jobs;

-- Enable Row Level Security on EVERY table
alter table public.documents enable row level security;
alter table public.topics enable row level security;
alter table public.concepts enable row level security;
alter table public.explanations enable row level security;
alter table public.puzzles enable row level security;
alter table public.puzzle_keys enable row level security;
alter table public.attempts enable row level security;
alter table public.mastery enable row level security;
alter table public.topic_levels enable row level security;
alter table public.companion_messages enable row level security;
alter table public.settings enable row level security;
alter table public.jobs enable row level security;
alter table public.rate_limits enable row level security;

-- RLS Policies: users can only access their own rows
create policy "Users manage own documents" on public.documents
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own topics" on public.topics
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own concepts" on public.concepts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own explanations" on public.explanations
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own puzzles" on public.puzzles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Note: puzzle_keys has RLS enabled and NO client policy (server-only via service role).

create policy "Users manage own attempts" on public.attempts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own mastery" on public.mastery
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own topic_levels" on public.topic_levels
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own companion_messages" on public.companion_messages
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own settings" on public.settings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users manage own jobs" on public.jobs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Note: rate_limits has RLS enabled and NO client policy (server-only via service role).

-- Grant table privileges to authenticated users (RLS still enforces user_id = auth.uid())
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.documents,
  public.topics,
  public.concepts,
  public.explanations,
  public.puzzles,
  public.attempts,
  public.mastery,
  public.topic_levels,
  public.companion_messages,
  public.settings,
  public.jobs
to authenticated;
