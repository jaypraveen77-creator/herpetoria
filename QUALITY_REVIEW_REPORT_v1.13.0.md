# Herpetoria v1.13.0 quality review

## Changes
- Added supplied Herpetoria emblem as a transparent PNG asset and used it in desktop navigation, mobile header and standalone cladogram pages.
- Added Western Ghats Explorer with ten sections based on the supplied content: overview, mountain regions, peaks and ranges, gaps and passes, habitats, forest types, geology and landforms, rivers and watersheds, herpetofaunal biogeography, and protected areas.
- Added responsive cards, tables, section tabs, expandable sidebar submenu, and references.
- Restyled standalone species-tree HTML to match the app's light green-and-white theme.
- Clarified the cladogram note to avoid repeated wording.

## Scientific caveats
- Northern, Central and Southern Western Ghats are practical divisions; boundaries vary across sources.
- Elevations are approximate and need authoritative source checks for formal use.
- The cladogram remains a checklist-organising educational tree, not a fully resolved species phylogeny.

## Verification
- Automated tests: 42 passed, 0 failed.
- HTML parsing passed for the app entry and three standalone tree HTML copies.
- Logo asset verified as RGBA with transparent outside corners.
- Production build not run: the current environment has no installed Vite package files or runnable Vite executable.
