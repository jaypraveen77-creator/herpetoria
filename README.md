# Herpetoria v1.10.0 — local-first herpetofauna field journal

Herpetoria is a React + Vite prototype for recording amphibian and reptile observations and browsing a working species reference list.

## What's included
- Species autocomplete using the bundled 618-entry amphibian and reptile checklist.
- Scientific names displayed in italics and common names displayed in sentence case.
- Automatic broad taxonomic-group selection when a species is selected.
- Locality search, manual coordinates, browser GPS, and EXIF GPS extraction from photographs.
- Save/resume drafts, multiple photographs, editing of saved observations, “Ask for ID”, visibility preferences, and CSV backups.
- Species inventory with S. No., scientific name, common name, group, and IUCN columns.
- Inventory search, genus/group/IUCN filters, alphabetical/group/IUCN sorting, and reset filters.
- Ethical herping guidance and photography tips for species identification.
- A collapsible classification explorer organised by broad group, inventory category, family and genus. Gecko and skink entries are grouped under Gekkonidae and Scincidae respectively.
- A Field guide section placeholder ready for future content.

## Inventory and classification notes
- The inventory was refreshed against `SWGTNK_verified.xlsx`. Family assignments added for geckos and skinks are broad classification assignments and should be checked against the taxonomic references used for your final checklist.
- Genus and higher-taxon heading rows are not listed as species.
- Missing common names and IUCN values display as `-`.
- IUCN values are displayed as supplied in the checklist and have not been independently verified.
- Asterisks used for endemicity in the workbook are removed from displayed scientific names; the existing endemicity metadata is retained where available.
- The classification explorer is a simplified navigation view, not a phylogenetic cladogram. Its branches do not indicate evolutionary relationships; verify taxonomy before scientific use.
- Turtles and tortoises remain a placeholder until their checklist information is supplied.

## v0.8 review fixes
- Corrected the Walkerana category: Walkerana species are shown under Frogs, not Toads. Toads are classified by Bufonidae rather than common-name wording.
- Added family-level grouping for geckos (Gekkonidae) and skinks (Scincidae), so their genera appear in the classification explorer.
- Corrected the caecilian family spelling to Grandisoniidae in the dataset.
- Fixed default observation timestamps to use local time rather than UTC.
- Added a mobile navigation drawer so all sections remain reachable on small screens.
- Coordinate entry now requires a valid latitude/longitude pair; photo GPS asks before replacing coordinates already entered.

## Important limitations
- Records and drafts are stored in this browser's localStorage on this device. Clearing browser data can remove them; export backups regularly.
- Visibility is a metadata preference only. It does not publish, share, or transmit observations. Community features require authentication and a shared backend.
- Large photos may fill browser storage. Keep images small and export data regularly.

## Run on Windows
Install Node.js LTS first. In PowerShell, from this folder run:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite. To run the dependency-free validation and migration checks, run `npm.cmd test`. To create a production build, run `npm.cmd run build`.


## v0.9 updates

- Rebranded the app as **Herpetoria** with the caption **Explore. Observe. Document.**
- Added Settings with local profile fields, UI appearance controls, accent colour choices, compact mode, and a developer settings preview. These settings customise the interface only; they do not edit source code or create an online account.
- Added observation-site weather, optional measured air temperature and relative humidity.
- Replaced native dropdowns for habitat, microhabitat, behaviour, life stage, identification confidence, location privacy and observation visibility with app-styled selection chips.
- Life-stage options are limited to Uncertain, Egg, Juvenile and Adult; legacy unsupported stages are normalised to Uncertain when records load.
- Updated the location flow with place search, current GPS capture, and Open / Obscured / Private location-privacy preferences. The preference does not automatically obscure or remove coordinates from CSV exports.
- Added weather, temperature, humidity and location privacy fields to CSV export.
- Profile and appearance settings are stored locally in the current browser. No login, cloud sync or community publishing is implemented.

## UI/UX refinement pass

- Consolidated shared colour, spacing, border, radius, and shadow tokens while preserving the existing field-journal visual direction.
- Improved contrast for muted labels, form hints, table metadata, empty states, and navigation.
- Added visible keyboard focus styles, explicit active-page navigation state, a keyboard-dismissable mobile drawer, and a close control for the drawer.
- Updated browser titles to reflect the active section.
- Added a distinct-species-name count to the observations dashboard; this is a count of distinct recorded names, not a taxonomically verified richness estimate.
- Improved small-screen layouts for dashboard metrics, filters, record rows, forms, and the inventory table.
- Kept the existing localStorage keys and observation/species data structure unchanged.


## Observation workflow refinement (v1.1)

- Improved checklist search ranking across scientific names, common names, genus and family; suggestions display family and the available IUCN field without implying missing status is known.
- Kept observation date/time as local wall time in the `datetime-local` field. Record creation and last-edit timestamps are separate ISO timestamps (`createdAt` and `updatedAt`); the observation time is never replaced by either. Legacy records without timestamp metadata remain marked as unknown rather than being assigned invented creation dates.
- Added shared validation for species/temporary label, valid calendar date/time, positive integer count, optional temperature and humidity ranges, coordinate ranges, and incomplete latitude/longitude pairs. Both coordinates may be left blank.
- Added habitat and microhabitat codes as display labels and additive `habitatCode` / `microhabitatCode` fields in saved records and CSV exports, while retaining the existing saved category strings so existing records and filters remain compatible.
- Added a saved-record detail view, photo thumbnails, timestamp distinctions, and a direct edit action. Delete remains confirmation-gated.
- Added debounced draft recovery and page-exit draft persistence, including the edit-record ID. Drafts remain local and are cleared only after a successful save.
- Photo reads now report invalid file types, oversize files and FileReader failures; invalid preview images are surfaced. Photo GPS values are range-checked. When coordinates are already present, the app explains the photo coordinates and asks before replacing them; Cancel preserves the entered coordinates.
- Avoided duplicating the first base64 photograph in the saved `photoData` compatibility field when a `photos` array is present, reducing localStorage use for newly saved records. Legacy single-photo records remain readable through the `photoData` fallback and are converted into the `photos` array when edited and saved; loading them does not duplicate their base64 payload.
- Added `schemaVersion: 2` as an additive record marker. Existing observation and draft localStorage keys are unchanged; no records are intentionally deleted or reset. CSV export now includes `updated_at` and `schema_version`.

### Validation and limitations

- `src/observationValidation.js` is dependency-free and has been exercised against valid records, missing species, incomplete coordinate pairs, latitude/longitude bounds, invalid calendar dates, invalid counts, and temperature/humidity boundaries.
- JSX transpilation and JSON parsing checks pass. A production Vite build and live browser workflow test could not be completed in this environment because dependency installation timed out.
- Photos are still stored as data URLs in browser localStorage. Removing the duplicated first-photo copy helps, but localStorage has limited capacity; large sets of photographs can still exceed it. Export backups regularly.
- `Obscured` location privacy remains a reminder/preference, not automatic coordinate generalisation.


## Educational resources (v1.2)

- Ethical herping covers animal welfare, safe non-handling defaults, refuge protection, responsible photography, sensitive-location privacy, and biosecurity.
- Photography guidance covers natural diagnostic views, scale, lighting, focus, colour integrity, EXIF/metadata and preparing an identification request.
- Field reference browses the existing checklist and explicitly distinguishes documented metadata from missing fields. It does not fabricate habitat, diagnostic characters, similar species or ranges.
- Glossary provides concise field-oriented definitions.
- Educational guidance is labelled separately from species-specific claims and links to traceable specialist sources. Content is not a substitute for expert identification, permits or local regulations.


## Local backup and coordinate privacy

- **CSV export** applies each record's location-privacy setting: `Open` exports valid exact coordinates, `Obscured` rounds valid coordinates to two decimal places, and `Private` omits latitude and longitude. Invalid or unknown privacy values default to omission. Other locality text is still exported, so review locality names before sharing.
- **JSON backup** is a full-fidelity restore file and includes exact coordinates, photographs, and local settings. It can contain sensitive locations and profile details; keep it private and do not use it as a public sharing export.
- **JSON restore** replaces the observations currently stored in this browser after confirmation. It validates the backup format, duplicate IDs, photo data shape, render-sensitive fields, and file size. Keep a separate backup of current records before restoring.
- The app remains local-first. No authentication, hosting, analytics, sync, or community backend has been added.


## Version 1.5.0 quality refinements

- Common-name casing is stored in the species data; display code no longer sentence-cases labels.
- CSV output prefixes formula-like cells to reduce spreadsheet formula-injection risk.
- Legacy observation records normalize missing group/location fields; a React error boundary provides a recovery screen.
- Species autocomplete supports combobox semantics and arrow-key selection. Browser Back/Forward follows the current view.
- Photos are resized to a maximum 1800-pixel edge and JPEG quality 0.82 before localStorage persistence; original EXIF GPS is read before resizing and still requires the existing confirmation workflow.
- A Vite config generates a same-origin static-asset service worker, and a web manifest is included for offline field use. Remote Google Fonts imports were removed.
- Runtime dependencies are pinned to exact versions.

Offline support caches the built application shell and static assets; place search still requires internet. Observations and resized photos remain in this browser's localStorage, so storage quotas still apply. Keep JSON backups private because they contain exact coordinates and photographs.

## Verification status

Automated tests and JSX transpilation checks pass in the development environment. A production Vite build and real-browser end-to-end test were not completed because the pinned Vite package was not available in the offline npm cache. Do not treat this as a full end-to-end sign-off until `npm ci`, `npm run build`, and browser workflows are exercised in an environment with dependency access.


## v1.6.0 refinement update

- Observation life stage, identification confidence, habitat, microhabitat, behaviour and weather use native selection lists.
- Life stage includes Tadpole.
- Switching pages resets the document scroll position so each field-resource page opens at the top.
- Regression suite: 20 automated tests.


## v1.7.0 educational resources update

- Replaced the short glossary with 157 field terms parsed from the supplied *Herpetology and Ecology Glossary*, organized into its ten source sections. Search and section filtering are available. The source's field-use guidance and reference links are retained in the page.
- Added local wildlife-image examples to Ethical herping and Photography for identification. These are illustrative, AI-generated visual examples, not species records or diagnostic references; the pages state this explicitly.
- Images are bundled locally, so these resource illustrations do not require an image-hosting service or network connection.
- Automated regression tests cover glossary content, categories, local image assets and the required disclaimers.

## v1.8.0 — glossary layout, themed selectors and cladogram
- Grouped glossary entries under a single section heading; removed repeated category labels from individual term cards.
- Replaced the observation form's browser-native dropdown popups with themed, keyboard-operable custom selectors.
- Added two-letter display codes for microhabitats and behaviours; stored labels remain human-readable.
- Prevented Tadpole from being selected for reptile observations and normalised an existing tadpole stage to Uncertain when a reptile is selected.
- Added a dedicated Cladogram side-menu page with a simplified broad-lineage tree for checklist groups, caveats and references.


## v1.9.0 UI and cladogram update

- Applied the themed custom menu style to inventory and observation filters as well as observation-form selectors.
- Made the desktop and mobile side navigation vertically scrollable.
- Grouped habitat/microhabitat and behaviour/weather in the same two-column field grid as temperature and humidity (collapsing to one column on narrow screens).
- Added the supplied standalone interactive regional cladogram HTML at `public/resources/south_indian_herpetofauna_tree.html` and linked it from the Cladogram page.
- The standalone tree is an educational regional starter tree, not a resolved species-level phylogeny; see its scientific-use note and verify taxonomy against current sources before publication.


## v1.10.0 — Research projects and field ethics

- Added a local-first Research Projects workspace for objectives, sites, target taxa, dates, methods, permits, field notes and status tracking.
- Observations can be assigned to a project; project names are included in CSV exports and JSON backups.
- Updated Ethical Herping with seven practical guidelines, an interactive field checklist, distress guidance and further reading.
- Replaced the remaining native dropdowns in Field Reference and Glossary with theme-matched menus.
- Observation microhabitat and behaviour codes now appear inline after the selected label, e.g. `Leaf litter (LL)`.
- Research projects and observations remain local to this browser; regular JSON backups are recommended.


## v1.11.0 — supplied photography guide and species tree

- Integrated the supplied Photography for Identification React guide, including diagnostic-view guidance, responsible scale use, lighting/focus, metadata, an interactive checklist, and references.
- Added the supplied 618-tip South Indian herpetofauna tree HTML, its JSON data, and source README under `public/resources/`.
- Embedded the interactive tree in the Cladogram workspace and added standalone HTML and JSON download links.
- Tree scope from the supplied bundle: 618 species tips (255 amphibians, 363 reptiles), 30 family labels and 109 genera. Higher-level relationships and unverified checklist taxonomy are clearly caveated.
- Automated tests include supplied-content presence and data-count checks.


## v1.13.0
- Added the Herpetoria frog-and-lizard emblem to the desktop sidebar, mobile header and standalone tree.
- Added the Western Ghats Explorer with ten navigable sections: overview, regions, peaks, gaps, habitats, forest types, geology, watersheds, herpetofaunal biogeography and protected areas.
- Restyled the standalone cladogram to match the app’s light green-and-white visual system.


## v1.14.0 — private hosted deployment preparation

- Added account-gated Supabase email/password authentication and automatic private workspace sync for observations, projects, profile settings and photos.
- Added a row-level-security SQL schema and private photo-storage policies under `supabase/schema.sql`.
- Added Netlify SPA deployment configuration, `.env.example`, and `DEPLOYMENT_GUIDE.md`.
- Local browser storage remains as a working cache and offline fallback for unconfigured development builds.
- This source package is deployment-ready scaffolding, not a deployed website. A Supabase project and hosting account must be configured by the owner.
