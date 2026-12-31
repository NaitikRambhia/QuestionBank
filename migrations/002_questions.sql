-- Question bank. Everything starts life as 'draft' until admin approves.

create table if not exists questions (
  id               uuid primary key default gen_random_uuid(),
  section          text not null check (section in ('rw', 'math')),
  domain           text not null,
  skill            text not null,
  difficulty       smallint not null check (difficulty between 1 and 3),
  stimulus_type    text not null default 'none'
                   check (stimulus_type in ('none', 'text', 'table', 'graph', 'svg')),
  stimulus         jsonb,               -- {body} for text, {columns, rows} for table, {svg} for svg, {spec} for graph
  stem             text not null,
  answer_type      text not null check (answer_type in ('mc', 'spr')),
  choices          jsonb,               -- ["A","B","C","D"] display strings for mc
  correct_answer   text not null,       -- letter for mc, value for spr
  accepted_answers jsonb,               -- spr: all acceptable equivalent forms
  explanation      jsonb not null,      -- {solution: str, wrong: {choice: reason}}
  status           text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  source           text not null default 'bank',  -- 'bank' | 'test'
  version          int not null default 1,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists questions_skill_idx on questions(section, domain, skill, status);
create index if not exists questions_status_idx on questions(status);
