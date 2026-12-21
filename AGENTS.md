# Fatma Hospital development

Before a feature change, read the latest root `memory.md`, inspect the working tree including untracked files, and trace the affected features through their source and CMS visibility rules. Preserve existing work and approvals. Investigate a missing section before replacing it with older code.

Use this checkout and `npm run dev` on localhost:3000 for development. Keep the workspace SQLite database, loopback binding and development review safeguards together. Use `npm run share` from this same checkout for the restricted public team preview. Do not serve development snapshots, mirror individual files, switch to another database or publish pending content to make a preview pass. Disposable automated test fixtures stay separate from the development site.

After changes, run targeted regressions for the changed features and previously completed sections. Use `npm run check:dev` against the running site, or `npm run check:dev -- <team-url>` for both environments. Verify the local and team previews in a fresh browser for UI changes. Use the existing portal regression suite for permissions, requests, CMS and production visibility. Record actual results, pending approvals and any unverified checks at the top of `memory.md`. Keep credentials and patient data out of logs.
