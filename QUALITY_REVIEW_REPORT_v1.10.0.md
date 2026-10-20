# Herpetoria v1.10.0 — Quality review report

## Changes
- Added a Research Projects workspace in the sidebar with create, edit, search, status tracking and delete controls.
- Project records include name, short code, site, target taxa, date range, status, research questions/objectives, sampling design/methods, permits/approvals and field notes/next actions.
- Observations can be assigned to a research project. Saved observations retain the project name, CSV exports include project ID/name, and JSON backups now include projects.
- Deleting a project detaches its ID from linked observations while retaining each observation's saved project-name snapshot and observation data.
- Updated Ethical Herping with seven guidelines, an interactive seven-point field checklist, guidance for distressed animals, an illustrative local image, and additional further-reading references.
- Replaced native dropdowns in Field Reference and Glossary with theme-matched custom menus.
- Observation microhabitat and behaviour codes now appear inline after the option text (e.g. `Leaf litter (LL)`, `Not recorded (NR)`).
- Preserved the existing checklist, cladogram and local-only architecture.

## Verification performed
- `npm test`: 31 tests passed, 0 failed.
- TypeScript `transpileModule` JSX syntax checks passed for `src/App.jsx`, `src/ResourcePages.jsx`, `src/Projects.jsx`, `src/Cladogram.jsx` and `src/main.jsx`.
- Test coverage includes project navigation, project backup round-tripping, field-resource dropdown styling, inline codes, and ethical-herping content.
- No native `<select>` elements remain under `src/`.

## Not verified
- `npm run build` could not run because the Vite executable/dependencies are not installed in this environment (`vite: not found`).
- No live browser end-to-end test was performed; visual layout, keyboard interaction and localStorage behaviour should be checked after running `npm install` and `npm run dev` locally.

## Data handling notes
- Projects and observations remain local to the current browser; no account, cloud sync, remote storage or sharing feature was added.
- JSON backups include research projects and can contain exact coordinates and photographs. Keep backup files private.
- Existing backups without a `projects` field remain supported; restoring such a legacy backup does not replace the current project list.
