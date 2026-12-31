-- Tests, assignments, attempts, responses, official scores.

create table if not exists tests (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  description   text not null default '',
  is_full_length boolean not null default false,
  status        text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  created_by    uuid references users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists test_modules (
  id             uuid primary key default gen_random_uuid(),
  test_id        uuid not null references tests(id) on delete cascade,
  section        text not null check (section in ('rw', 'math')),
  module_number  int not null,               -- 1 or 2 within the section
  position       int not null,               -- order in the test (1..4 for full tests)
  question_count int not null,
  time_limit_sec int not null,
  unique (test_id, section, module_number)
);

create table if not exists test_items (
  id          uuid primary key default gen_random_uuid(),
  module_id   uuid not null references test_modules(id) on delete cascade,
  position    int not null,
  question_id uuid not null references questions(id),
  unique (module_id, position)
);

create table if not exists assignments (
  id           uuid primary key default gen_random_uuid(),
  creator_id   uuid not null references users(id),
  title        text not null,
  type         text not null check (type in ('test', 'questions', 'set')),
  test_id      uuid references tests(id),
  question_ids jsonb,                          -- explicit list for type='questions'
  filters      jsonb,                          -- {section, domain, skill, difficulty} for type='set'
  due_at       timestamptz,
  timed        boolean not null default true,
  time_limit_sec int,
  status       text not null default 'active' check (status in ('active', 'closed')),
  created_at   timestamptz not null default now()
);

create table if not exists assignment_students (
  assignment_id uuid not null references assignments(id) on delete cascade,
  student_id    uuid not null references users(id) on delete cascade,
  primary key (assignment_id, student_id)
);

create table if not exists attempts (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references users(id),
  assignment_id  uuid references assignments(id),
  test_id        uuid references tests(id),
  status         text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'expired')),
  module_index   int not null default 0,       -- index into ordered test_modules
  module_deadline timestamptz,                 -- server-authoritative timer
  break_until    timestamptz,                  -- set during the 10-minute section break
  score          numeric,
  max_score      numeric,
  started_at     timestamptz not null default now(),
  submitted_at   timestamptz,
  created_at     timestamptz not null default now()
);
create index if not exists attempts_student_idx on attempts(student_id);

create table if not exists responses (
  id          uuid primary key default gen_random_uuid(),
  attempt_id  uuid not null references attempts(id) on delete cascade,
  question_id uuid not null references questions(id),
  answer      text,                            -- letter or numeric string; null = unanswered
  flagged     boolean not null default false,
  eliminated  jsonb not null default '[]',     -- eliminated choice letters
  time_ms     int not null default 0,
  correct     boolean,
  saved_at    timestamptz not null default now(),
  unique (attempt_id, question_id)
);
create index if not exists responses_attempt_idx on responses(attempt_id);

create table if not exists official_scores (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references users(id) on delete cascade,
  test_date   date not null,
  rw_score    int,
  math_score  int,
  total       int,
  is_official boolean not null default true,   -- false = unofficial estimate from practice bank
  notes       text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists official_scores_student_idx on official_scores(student_id);
