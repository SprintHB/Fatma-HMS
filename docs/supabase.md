# Supabase PostgreSQL setup

For Supabase Auth, public patient bookings and lab report requests, follow the [request workflow migration and release instructions](patient-requests.md). The private HMS transfer below does not create the public request tables.

The website uses the server-side pg driver and the private `hms` schema. Existing accounts, login sessions and permission checks remain application-managed. Media and protected reports use PostgreSQL bytea columns. Keep this schema out of the Supabase Data API.

## Configure the connection

Set HMS_DATABASE=supabase and server-only SUPABASE_DB_URL for the same project as the API. Use a least-privilege runtime account and URL-encode credentials. TLS verification is required. Supply SUPABASE_DB_CA as PEM with escaped newlines when needed. Keep the private schema out of exposed schemas.

## Reconcile historical data

Preserve a consistent backup including SQLite WAL state. The normal application does not open SQLite. Only an isolated loopback test fixture may use that adapter.

Both npm run db:prepare and npm run db:import currently invoke the reconciliation script without its write flag. Neither creates the schema. With an approved destination and private connection the comparison is read-only. It checks settings, roles, revisions, media and audit. Users, credentials, sessions, attempts and operational records are excluded. Never assume these records were transferred. Review the differences, establish ownership and separately approve any migration of missing records. Never initialize a replacement admin or seed data on an existing project.

See the [Hostinger runbook](../hostinger-deployment-steps.md) for schema review, backup, validation and rollback. Restore the prior compatible app against the reconciled PostgreSQL database for rollback.
