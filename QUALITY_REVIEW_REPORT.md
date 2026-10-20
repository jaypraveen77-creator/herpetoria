# Herpetoria 1.5.0 — Quality Review Follow-up

Date: 20 October 2026

## Fixes applied

1. Removed the `sentenceCase` display helper. Checklist common names are stored with intended casing and rendered directly.
2. Hardened CSV cell serialization against spreadsheet formula injection for values beginning with `=`, `+`, `-`, or `@`, including values preceded by whitespace/control characters.
3. `normalizeObservationRecords` now defaults missing group, location, species, and common-name fields; unsafe group-class rendering uses a fallback. Added a React error boundary with a reload/recovery message.
4. Corrected the requested genus spellings: `Platyplecturus` → `Platyplectrurus`, `Plecturus` → `Plectrurus`, `Pseudoplecturus` → `Pseudoplectrurus`, `Gerrhophilus` → `Gerrhopilus`, and `Sibnyophis` → `Sibynophis`. Historical names are retained in `originalScientificName`/synonym mapping; saved observation records are not rewritten. Corrected `Rhabdops olivaceaus` to `Rhabdops olivaceus`. Removed non-status text from the `iucn` field and retained a note that the status needs verification. Removed the double space in “Serrated Fan-throated Lizard”.
5. Disambiguated the previously repeated common names with sourced alternatives: Rao's Burrowing Frog, Short-headed Burrowing Frog, Mangaluru Narrow-mouthed Frog, Laterite Narrow-mouthed Frog, Günther's Burrowing Snake, and Madura Shieldtail. Relevant references include Amphibian Species of the World and The Reptile Database.
6. Reassigned the listed natricine genera to Natricidae, including Amphiesma, Atretium, Fowlea, Rhabdophis, Rhabdops, and Sahyadriophis. `Sibynophis` remains in Colubridae because it is not a natricid genus in the checklist's family-level treatment. The family changes follow the Western Ghats reptile checklist: https://threatenedtaxa.org/index.php/JoTT/checklists/reptiles/westernghats
7. Resized images to a maximum 1800-pixel edge and JPEG quality 0.82 before storing them. Input files up to 20 MB are accepted for processing; EXIF GPS is read before resizing. Images remain in localStorage, so quota limitations are reduced, not eliminated.
8. Added combobox semantics and Arrow Up/Down/Enter/Escape support to species autocomplete. Inventory serial numbers remain stable when filtering. Removed `capture="environment"` so users can select from the gallery.
9. Added hash-based history navigation so Back/Forward follows app views. Added a React error boundary to reduce the risk of an unrecoverable blank screen.
10. Removed the remote Google Fonts `@import`; added `vite.config.js`, a web manifest, and a generated service worker to cache the built shell/static assets. Place lookup still needs internet.
11. Replaced `latest` dependency ranges with exact pinned versions.
12. Updated footer naming to Herpetoria.

## Verification performed

- `node --test`: **18 passed, 0 failed**.
- TypeScript `transpileModule` JSX syntax checks: `src/App.jsx`, `src/ResourcePages.jsx`, and `src/main.jsx` passed.
- `node --check`: Vite config and utility modules passed.
- Checklist checks: 618 entries retained; no exact duplicate scientific-name strings; common names are unique after disambiguation; targeted cleanup assertions passed.
- `npm run build`: **not passed / blocked** — `vite: not found`. `npm ci --offline` could not retrieve the Vite tarball because it is not present in the local npm cache.
- Real-browser end-to-end checks were **not run**: navigation, CRUD, storage quota failure, offline reload, PWA/service-worker behaviour, and mobile/tablet/desktop interactions still need runtime verification.

## Remaining limitations

- Photos are still stored as base64 strings in localStorage; image resizing lowers storage pressure but does not replace IndexedDB. Browser quota failures remain possible and must be tested.
- The service worker is generated during Vite production builds; until a successful build is produced and served, offline caching is not operationally verified.
- No public deployment, authentication, analytics, sync, online accounts, or community features were added. This remains a personal local-first application.
- Taxonomy and common-name updates were limited to the specific corrections requested and directly supportable source checks. The entire 618-taxon checklist has not been independently revalidated. Existing observations are not auto-migrated to new checklist labels.
