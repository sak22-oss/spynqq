/*
# spynQ Schema - Add columns, RLS policies, realtime

1. Column additions:
- djs.user_id (uuid FK to auth.users)
- requests.guest_id (uuid)

2. RLS policies for all 4 tables

3. Realtime publication for requests and events
*/

ALTER TABLE djs ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE requests ADD COLUMN IF NOT EXISTS guest_id uuid;

-- djs policies
DROP POLICY IF EXISTS "djs_select_own" ON djs;
CREATE POLICY "djs_select_own" ON djs FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "djs_insert_own" ON djs;
CREATE POLICY "djs_insert_own" ON djs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "djs_update_own" ON djs;
CREATE POLICY "djs_update_own" ON djs FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "djs_delete_own" ON djs;
CREATE POLICY "djs_delete_own" ON djs FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- events policies
DROP POLICY IF EXISTS "events_select_own" ON events;
CREATE POLICY "events_select_own" ON events FOR SELECT TO authenticated USING (dj_id = (SELECT id FROM djs WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "events_insert_own" ON events;
CREATE POLICY "events_insert_own" ON events FOR INSERT TO authenticated WITH CHECK (dj_id = (SELECT id FROM djs WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "events_update_own" ON events;
CREATE POLICY "events_update_own" ON events FOR UPDATE TO authenticated USING (dj_id = (SELECT id FROM djs WHERE user_id = auth.uid())) WITH CHECK (dj_id = (SELECT id FROM djs WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "events_delete_own" ON events;
CREATE POLICY "events_delete_own" ON events FOR DELETE TO authenticated USING (dj_id = (SELECT id FROM djs WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "events_anon_select" ON events;
CREATE POLICY "events_anon_select" ON events FOR SELECT TO anon USING (status = 'active');

-- requests policies
DROP POLICY IF EXISTS "requests_anon_select" ON requests;
CREATE POLICY "requests_anon_select" ON requests FOR SELECT TO anon USING (event_id IN (SELECT id FROM events WHERE status = 'active'));

DROP POLICY IF EXISTS "requests_anon_insert" ON requests;
CREATE POLICY "requests_anon_insert" ON requests FOR INSERT TO anon WITH CHECK (event_id IN (SELECT id FROM events WHERE status = 'active'));

DROP POLICY IF EXISTS "requests_dj_select" ON requests;
CREATE POLICY "requests_dj_select" ON requests FOR SELECT TO authenticated USING (event_id IN (SELECT id FROM events WHERE dj_id = (SELECT id FROM djs WHERE user_id = auth.uid())));

DROP POLICY IF EXISTS "requests_dj_update" ON requests;
CREATE POLICY "requests_dj_update" ON requests FOR UPDATE TO authenticated USING (event_id IN (SELECT id FROM events WHERE dj_id = (SELECT id FROM djs WHERE user_id = auth.uid()))) WITH CHECK (event_id IN (SELECT id FROM events WHERE dj_id = (SELECT id FROM djs WHERE user_id = auth.uid())));

-- pilot_codes policies
DROP POLICY IF EXISTS "pilot_codes_anon_select" ON pilot_codes;
CREATE POLICY "pilot_codes_anon_select" ON pilot_codes FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "pilot_codes_auth_insert" ON pilot_codes;
CREATE POLICY "pilot_codes_auth_insert" ON pilot_codes FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "pilot_codes_auth_update" ON pilot_codes;
CREATE POLICY "pilot_codes_auth_update" ON pilot_codes FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "pilot_codes_auth_delete" ON pilot_codes;
CREATE POLICY "pilot_codes_auth_delete" ON pilot_codes FOR DELETE TO authenticated USING (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE requests;
ALTER PUBLICATION supabase_realtime ADD TABLE events;
