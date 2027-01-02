-- Per-assignment control over whether the post-test review shows
-- worked explanations or just right/wrong marking.
alter table assignments
  add column if not exists show_explanations boolean not null default true;
