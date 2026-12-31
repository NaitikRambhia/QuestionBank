-- Link bank questions back to the test/module they were generated for.
alter table questions add column if not exists test_ref text;
alter table questions add column if not exists item_index int;
create index if not exists questions_test_ref_idx on questions(test_ref, item_index);
