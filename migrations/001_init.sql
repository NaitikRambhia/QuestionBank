-- Core auth + users. Extend with questions/tests/assignments in later migrations.

create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  name          text not null default '',
  role          text not null check (role in ('admin', 'student')),
  password_hash text,               -- null until the user sets their password
  status        text not null default 'active' check (status in ('active', 'disabled')),
  extra_time_sec int not null default 0,  -- per-student extra time allowance
  created_by    uuid references users(id),
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists sessions (
  id         text primary key,       -- random token, stored hashed? keep plaintext token as PK (high entropy)
  user_id    uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions(user_id);

create table if not exists password_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  token_hash text not null unique,   -- sha256 of the emailed token
  purpose    text not null check (purpose in ('set_password', 'reset_password')),
  expires_at timestamptz not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists password_tokens_user_idx on password_tokens(user_id);
