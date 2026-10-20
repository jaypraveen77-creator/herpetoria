# Herpetoria v1.14.0 — Private hosted deployment preparation

## Delivered

- Supabase email/password account screen and private account gate for production builds.
- Cloud workspace sync for observations, research projects and profile settings, including merge-by-ID/latest `updatedAt` logic on sign-in and before writes.
- Photo uploads to a private Supabase Storage bucket; photo objects are addressed by authenticated user UUID and remain non-public.
- Session persistence and refresh-token handling, sign-out with a cache-removal warning, sync status, retry on the browser's `online` event, and explicit local-cache fallback after a cloud connection failure.
- Row-level-security SQL schema for per-user workspace rows and private photo objects.
- Netlify build/SPA routing configuration, environment example, no-index metadata, `robots.txt`, PWA icons/manifest, and deployment guide.
- Existing local browser cache, JSON backup/restore, CSV export, research projects, species inventory, field resources, cladogram and Western Ghats Explorer retained.

## Security design

- The browser uses only `VITE_SUPABASE_URL` and a Supabase anon/publishable key; no service-role key is included.
- Workspace reads/writes are protected by RLS requiring `auth.uid() = user_id`.
- Photo storage is private, with Storage policies restricting each object to the authenticated user's UUID folder.
- `robots.txt` and no-index metadata discourage indexing but are not considered access control.
- Exact locations, notes and project records are never intentionally exposed through public URLs or public storage.

## Verification completed

- `npm test`: **46 tests passed, 0 failed**.
- TypeScript transpile checks with JSX enabled: all 7 source JSX files passed.
- `node --check src/cloudSync.js`: passed.
- `node --check tests/deployment-security.test.js`: passed.
- ZIP integrity check: performed after packaging.

## Not yet verified / required before real research use

- A production Vite build could not be run in this environment because Vite's executable/dependencies were not installed; the environment's package install attempt timed out. The project needs a normal `npm install` in a network-enabled environment followed by `npm run build`.
- No hosting URL or Supabase project has been created from this session. Owner must apply `supabase/schema.sql`, set Netlify environment variables, configure email confirmation/site URLs, deploy, and run the two-user isolation test in `DEPLOYMENT_GUIDE.md`.
- Cloud sync was not integration-tested against a live Supabase backend. Automated tests validate source/configuration and existing app tests, not live authentication, RLS, Storage or cross-device operation.
- Workspace JSONB is an initial single-row-per-user architecture. Large projects may eventually need normalized observation/project tables, versioning and richer conflict resolution.
- Maintain encrypted/offline JSON backups and do not use real sensitive locality records until the deployed RLS and cross-account isolation tests pass.
