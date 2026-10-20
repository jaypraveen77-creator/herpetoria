# Herpetoria v1.9.0 — Quality review report

## Changes
- Replaced remaining native dropdowns in species inventory and observation list filters with themed, scrollable custom menus.
- Set the sidebar to a viewport-height scroll container on desktop and mobile, with a thin scrollbar and scroll containment.
- Kept Habitat, Microhabitat, Behaviour/activity, and Weather in the same two-column field grid as Air temperature and Relative humidity; responsive CSS collapses this to one column on narrow screens.
- Added the user-supplied standalone interactive South Indian herpetofauna tree to `public/resources/south_indian_herpetofauna_tree.html`, linked it from the in-app Cladogram page, and retained its own search and expand/collapse controls.
- Reptile observations continue to disable Tadpole as a life-stage option.

## Cross-checks
- Source HTML has one tree data object, interactive search and expand/collapse handlers, and an explicit scientific-use warning that this is a regional starter tree rather than a resolved species-level phylogeny.
- The standalone tree contains caecilian and anuran branches and a reptile lineage through Sauropsida, Lepidosauria and Squamata, with representative families/genera and reference links. It includes several context-only taxa (e.g. Mammalia and tuatara) and marks some taxonomy/placement for verification; these are disclosed in the source and should not be interpreted as checklist records.
- Cross-check against `src/species.json` now finds all **30/30 distinct family labels** and **109/109 distinct genus labels** from the current checklist represented in the standalone tree. Five missing families and 42 missing genera were added under the family/lineage labels currently recorded in the checklist. These placements preserve checklist coverage, not independent taxonomic validation.
- Added links to Amphibian Species of the World, AmphibiaWeb, The Reptile Database, and Tree of Life Web Project to the standalone HTML; caveats explain that taxon labels and placements still require scientific verification. A copy is included at the project root for convenience.

## Verification status
- Automated tests: **27 passed, 0 failed**.
- TypeScript JSX transpilation check: `App.jsx`, `Cladogram.jsx`, `ResourcePages.jsx`, and `main.jsx` passed.
- Standalone cladogram JavaScript syntax check: passed; HTML parser tokenization: passed.
- Production build could not run because Vite is not installed in this environment (`vite: not found`). Browser interaction/visual regression testing therefore remains outstanding.
