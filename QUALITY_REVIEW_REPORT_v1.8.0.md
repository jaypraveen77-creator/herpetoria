# Herpetoria v1.8.0 — update and verification report

## Changes
- Glossary terms now appear beneath one section heading per category; category labels are no longer repeated inside each term card. Search and section filtering remain available.
- Observation form selectors now use a custom theme-matched menu with selected/hover states, keyboard arrow navigation, Escape handling, and outside-click dismissal.
- Added two-letter codes to microhabitat and behaviour options. The saved observation values remain the readable labels; codes are display aids and CSV export schema was not changed.
- Tadpole is disabled when the selected observation group is Reptile. Selecting a reptile resets an existing Tadpole value to Uncertain; imported reptile records with that invalid combination are normalised the same way.
- Added a new Cladogram navigation page showing broad relationships for the checklist groups, explanatory caveats, and links to Amphibian Species of the World, AmphibiaWeb, The Reptile Database, and Tree of Life Web Project.
- Version updated to 1.8.0.

## Verification performed
- `npm test`: 24 tests passed, 0 failed.
- Reviewed JSX source delimiters for `App.jsx`, `ResourcePages.jsx`, `Cladogram.jsx`, and `main.jsx`.
- Confirmed the glossary contains 157 terms across 10 categories and the checklist contains 618 entries.

## Not verified
- A production Vite build and live browser/end-to-end interaction tests were not run because project dependencies are not installed in this environment. The source-level tests do not replace a browser test, especially for the custom dropdown interaction and visual layout.
- Cladogram is deliberately a simplified group-level teaching schematic, not a species-level phylogenetic reconstruction. It does not encode branch lengths or divergence times, and the listed lizard groups should not be interpreted as one monophyletic clade.
