-- Owner review only. Rehearse on an isolated restored database as the schema owner.
-- The default ROLLBACK discards this proposal. Never run at application startup.
-- Keep the existing migration identity outside the web host. No role membership,
-- ownership transfer, public grants, Auth changes, default grants or RLS bypass.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '15s';
SET LOCAL search_path = pg_catalog;
-- Identity allocation is implicit. Never grant setval, direct nextval or sequence
-- reads. Reject a legacy SERIAL schema instead of broadening the runtime grants.
DO $baseline$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_attribute
    WHERE attrelid='hms.revisions'::regclass AND attname='id'
      AND attidentity IN ('a','d') AND NOT attisdropped
  ) OR pg_get_serial_sequence('hms.revisions','id') IS NULL THEN
    RAISE EXCEPTION 'Expected an identity-backed hms.revisions.id';
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='fh_runtime') THEN
    RAISE EXCEPTION 'Existing runtime identity requires separate review';
  END IF;
END $baseline$;
CREATE ROLE fh_runtime NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 8;
ALTER ROLE fh_runtime SET search_path = pg_catalog;
ALTER ROLE fh_runtime SET idle_in_transaction_session_timeout = '30s';
DO $proposal$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO fh_runtime', current_database());
END $proposal$;
GRANT USAGE ON SCHEMA hms TO fh_runtime;

-- Existing portal code handles authorization, password changes and sign-in throttling.
GRANT SELECT ON hms.bootstrap TO fh_runtime;
GRANT UPDATE (hash) ON hms.bootstrap TO fh_runtime;
GRANT SELECT, INSERT, DELETE ON hms.settings, hms.sessions TO fh_runtime;
GRANT SELECT, INSERT, DELETE ON hms.attempts, hms.roles TO fh_runtime;
GRANT UPDATE (count) ON hms.attempts TO fh_runtime;
GRANT UPDATE (name, grants) ON hms.roles TO fh_runtime;
GRANT SELECT, INSERT ON hms.users TO fh_runtime;
GRANT UPDATE (name, hash, role, dept, enabled) ON hms.users TO fh_runtime;

-- No report body replacement, audit changes, deletion or registration access.
GRANT SELECT, INSERT ON hms.audit, hms.media, hms.records TO fh_runtime;
GRANT UPDATE (status, assigned) ON hms.records TO fh_runtime;
GRANT SELECT ON hms.revisions TO fh_runtime;
GRANT INSERT (section, content, author, at, live), UPDATE (live) ON hms.revisions TO fh_runtime;

-- All live private tables have RLS enabled. A new non-owner otherwise sees no rows.
-- Scope policies to the server role only. Existing grants limit allowed operations.
-- This identity is trusted across rows. It must never be issued to a browser.
DO $policies$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['bootstrap','settings','sessions','attempts','roles',
                           'users','audit','media','records','revisions'] LOOP
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid=format('hms.%I',t)::regclass) THEN
      RAISE EXCEPTION 'Review RLS before proceeding';
    END IF;
    EXECUTE format('CREATE POLICY fh_runtime_read ON hms.%I FOR SELECT TO fh_runtime USING (true)',t);
    IF t <> 'bootstrap' THEN
      EXECUTE format('CREATE POLICY fh_runtime_insert ON hms.%I FOR INSERT TO fh_runtime WITH CHECK (true)',t);
    END IF;
    IF t IN ('bootstrap','attempts','roles','users','records','revisions') THEN
      EXECUTE format('CREATE POLICY fh_runtime_update ON hms.%I FOR UPDATE TO fh_runtime USING (true) WITH CHECK (true)',t);
    END IF;
    IF t IN ('settings','sessions','attempts','roles') THEN
      EXECUTE format('CREATE POLICY fh_runtime_delete ON hms.%I FOR DELETE TO fh_runtime USING (true)',t);
    END IF;
  END LOOP;
END $policies$;

-- Fail if inherited privileges would defeat the separation.
DO $checks$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='fh_runtime' AND
       (rolcanlogin OR rolinherit OR rolsuper OR rolcreatedb OR rolcreaterole
        OR rolreplication OR rolbypassrls OR rolconnlimit <> 8))
    OR EXISTS (SELECT FROM pg_auth_members WHERE member='fh_runtime'::regrole)
    OR EXISTS (SELECT FROM pg_namespace WHERE nspname !~ '^pg_(toast_)?temp_'
               AND has_schema_privilege('fh_runtime',oid,'CREATE'))
    OR has_database_privilege('fh_runtime',current_database(),'CREATE')
    OR EXISTS (SELECT FROM pg_class WHERE relnamespace='hms'::regnamespace
               AND CASE WHEN relkind='S' THEN has_sequence_privilege('fh_runtime',oid,'USAGE,SELECT,UPDATE') ELSE false END)
    OR EXISTS (SELECT FROM pg_class WHERE relnamespace='hms'::regnamespace
               AND relkind IN ('r','p') AND
               (NOT relrowsecurity OR has_table_privilege('fh_runtime',oid,'TRUNCATE,TRIGGER,REFERENCES')))
    OR has_table_privilege('fh_runtime','hms.doctor_registration','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('fh_runtime','hms.records','DELETE')
    OR has_column_privilege('fh_runtime','hms.records','file','UPDATE')
    OR has_column_privilege('fh_runtime','hms.revisions','content','UPDATE')
    OR has_table_privilege('fh_runtime','hms.audit','UPDATE,DELETE')
    OR has_table_privilege('fh_runtime','hms.media','UPDATE,DELETE')
    OR has_table_privilege('fh_runtime','public.patient_bookings','SELECT,INSERT,UPDATE,DELETE')
    OR has_schema_privilege('anon','hms','USAGE')
    OR has_schema_privilege('authenticated','hms','USAGE') THEN
    RAISE EXCEPTION 'Review inherited privileges';
  END IF;
END $checks$;

-- Keep NOLOGIN until separate approval. Provision credentials in the host secret
-- store after review. Do not grant this role to authenticator, anon or authenticated.
ROLLBACK;
