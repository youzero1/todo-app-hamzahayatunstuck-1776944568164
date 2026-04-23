-- Run this SQL in your Supabase SQL Editor to create the todos table.
-- After running, click "Refresh schema" in the Summon Database panel.

CREATE TABLE IF NOT EXISTS todos (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE todos ENABLE ROW LEVEL SECURITY;

-- Allow anonymous reads
CREATE POLICY "todos_anon_select" ON todos
  FOR SELECT TO anon USING (true);

-- Allow anonymous inserts
CREATE POLICY "todos_anon_insert" ON todos
  FOR INSERT TO anon WITH CHECK (true);

-- Allow anonymous updates
CREATE POLICY "todos_anon_update" ON todos
  FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Allow anonymous deletes
CREATE POLICY "todos_anon_delete" ON todos
  FOR DELETE TO anon USING (true);
