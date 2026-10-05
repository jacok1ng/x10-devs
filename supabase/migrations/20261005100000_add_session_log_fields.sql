alter table training_sessions
  add column completed_at timestamptz,
  add column tempo text,
  add column notes text;
