# Herpetoria private hosted deployment

This package is prepared for a static frontend deployment on Netlify with Supabase Auth, a private Postgres workspace row, and private photo storage. **It is not deployed yet**: you must create/configure the hosting and Supabase projects using accounts you control.

## Architecture and privacy

- Frontend: Vite + React static site; Netlify serves `dist/` and rewrites app routes to `index.html`.
- Authentication: Supabase email/password authentication. Enable email confirmation in Supabase Auth settings before inviting/creating accounts.
- Workspace: one `herpetoria_workspaces` row per user. Row-level security policies compare `auth.uid()` to `user_id` for every operation.
- Photos: private `herpetoria-private` Storage bucket. Storage policies restrict objects to the authenticated user's UUID folder. No public photo URLs are created.
- Species coordinates and field notes are private workspace JSON and are never exposed by a public API. Do not add public sharing or public read policies.
- Frontend configuration uses only `VITE_SUPABASE_URL` and the Supabase anon/publishable key. **Never put a service-role key in Vite variables or client code.**
- The app keeps local browser storage as an offline working cache. Cloud sync requires internet. Keep periodic JSON exports as an independent backup.

## Deployment steps

1. Create a Supabase project under your account.
2. In the Supabase SQL Editor, run all of `supabase/schema.sql`.
3. In Supabase Authentication settings, configure the site URL to your eventual HTTPS Netlify URL and add that URL to the allowed redirect URLs. Enable email confirmation; set up SMTP for reliable confirmation emails before broad use.
4. Create a **private** GitHub repository for this source. Do not commit `.env` files, observation backups, private field data, service-role keys or user records.
5. Import the repository into Netlify. The included `netlify.toml` sets `npm run build` and publishes `dist`.
6. In Netlify Site configuration → Environment variables, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the Project URL and anon/publishable key from Supabase. These frontend values are not a substitute for RLS; the SQL policies are mandatory.
7. Trigger a fresh deploy after setting the variables.
8. In Supabase Auth, set the final site URL and allowed redirect URLs to the exact HTTPS site URL. Create a test account and verify email confirmation and sign-in.
9. Test with two separate browsers/devices: sign in, create a test project and observation, attach a non-sensitive test photo, wait for the sync status to report success, then sign in on the second device and verify records/photos appear.
10. Verify account isolation: a second test user must not be able to read the first user's workspace or storage objects. Do not put real sensitive coordinates in until this test passes.

## Local development

PowerShell can block `npm.ps1` depending on execution policy. On Windows use `npm.cmd install` and `npm.cmd run dev`. Copy `.env.example` to `.env.local` and fill in your Supabase URL and anon/publishable key to test the cloud login flow. Never commit `.env.local`.

## Cloud sync behaviour and limitations

- After login, local and cloud records are merged by record ID; the newer `updatedAt` copy wins for matching records. Projects merge by ID. Cloud settings take precedence when a cloud workspace exists.
- Sync is debounced after changes. Keep the app open and online until the status says the workspace synced.
- Photos are uploaded to private Storage and represented in the workspace by private object paths. Each photo must be 10 MB or smaller and use an allowed image MIME type.
- This first cloud version uses a single JSONB workspace row per account for simplicity. For very large datasets, multi-user teams, complex audit trails, or long-term production research, migrate observations/projects into separate normalized tables and add explicit conflict resolution/version history.
- The frontend is publicly downloadable code, as with all static websites. Privacy is enforced by authentication and database/storage RLS, not by hiding the URL.
- `robots.txt` asks crawlers not to index the site but is not an access-control mechanism.

## Pre-launch verification checklist

- [ ] Supabase SQL applied without errors.
- [ ] RLS enabled and policies verified for workspace and storage.
- [ ] Email confirmation and SMTP configured.
- [ ] Netlify environment variables set, no secrets committed.
- [ ] Production build succeeds.
- [ ] Sign-up, sign-in, refresh, sign-out work.
- [ ] Records, projects, settings, and photos sync across two devices.
- [ ] Second-user isolation tested.
- [ ] Exact coordinates and sensitive notes are not present in public URLs, public storage, analytics, or logs.
- [ ] JSON backup exported and retained securely.
