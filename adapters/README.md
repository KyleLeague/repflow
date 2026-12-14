# Optional journal API

The main app runs entirely in the browser. These files retain the server-side storage pattern of the hosted edition, with authentication and database provisioning left to the host.

1. Apply `schema.sql` once to your own D1 database.
2. Mount `handleJournal(request, db, verifiedUserId)` at `/api/journal` in a same-origin server. Derive the ID from your verified server session. Pass null for anonymous requests. Never trust a user ID supplied by the browser. Keep authentication, access checks and secrets server-side.
3. In `app/page.tsx`, switch the useJournal import from `./sync` to `../adapters/remote-sync`. Adapt the storage labels in app/lang.ts and app/page.tsx to indicate server sync. Build and run with your server.

GET returns a cache namespace, revision and journal for the signed-in account. PUT sends a revision and validated journal. Stale revisions return HTTP 409. The optional sync client caches pending changes in the browser, so use a private browser profile. The two storage modes have separate data. Switching modes does not migrate records.
