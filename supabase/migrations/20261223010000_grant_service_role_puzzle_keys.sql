-- Puzzle answer keys are intentionally hidden from authenticated users.
-- The server-only service role must read keys during grading and insert them
-- after puzzle generation. RLS remains enabled with no user-facing policies.
grant select, insert on table public.puzzle_keys to service_role;
