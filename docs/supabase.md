# Supabase PostgreSQL setup

For Supabase Auth, public patient bookings and lab report requests, follow the [request workflow migration and release instructions](patient-requests.md). The private HMS transfer below does not create the public request tables.

The website uses the server-side pg driver and the private `hms` schema. Existing accounts, login sessions and permission checks remain application-managed. Media and protected reports use PostgreSQL bytea columns. Keep this schema out of the Supabase Data API.

## Configure the connection

1. Create `.env.local` using `.env.example` as a guide. Keep `HMS_DATABASE=sqlite` while preparing the transfer.
2. Set `SUPABASE_DB_URL` to the complete PostgreSQL connection URI from the target project, with the database password URL-encoded. A server-side pooler URI works with the parameterized queries. Use an account that can create and own the schema. Never place the URI in a public variable or commit it.
3. The driver verifies TLS certificates. If the endpoint requires a private CA, set `SUPABASE_DB_CA` to its PEM certificate with line breaks written as `\n`. Each app process uses at most four pooled connections.

## Transfer this workspace

Stop writes and back up the SQLite database before copying anything. Use a trusted destination authorized to hold every local record and upload. Confirm the project and database in the URI first.

```powershell
npm run db:import
```

This command uses `SUPABASE_DB_URL` even while the app is in SQLite mode. It creates the schema in `supabase/hms.sql`, opens SQLite read-only and imports the data in one transaction. It refuses populated destination data tables. It preserves account hashes, roles, audit entries, content revisions, uploads and operational records. Login sessions and failed-login counters stay behind. Review the printed row counts.

After a successful import, set `HMS_DATABASE=supabase`, restart Next.js and sign in with your existing account. Verify published content, account permissions and an authorized report download before resuming writes. Set the same server environment in deployment. The app does not synchronize the two databases.

## Start with an empty database instead

For a new installation only, run `npm run db:prepare`, set `HMS_DATABASE=supabase`, run `npm run setup:admin` once and start the app. Initializing an administrator before importing makes the target nonempty.

## Rollback and checks

Before accepting new writes, switch back to `HMS_DATABASE=sqlite` and restart to use the original file. If PostgreSQL has already accepted writes, reconcile those changes first. The portal smoke test in `scripts/check-portals.mjs` always uses temporary SQLite storage. It does not test the remote connection.
