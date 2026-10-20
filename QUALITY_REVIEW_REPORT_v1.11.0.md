# Herpetoria v1.11.0 — Quality Review Report

## Changes integrated

1. Replaced the prior compact Photography for Identification resource with the user's supplied React guide. It includes whole-animal/habitat views, diagnostic views for frogs and reptiles, safe size documentation, lighting/colour accuracy, focus, metadata/field notes, a user-interactive checklist, and references.
2. Added the supplied South Indian herpetofauna species-tree HTML, tree JSON and README to `public/resources/`.
3. Embedded the supplied interactive HTML in the Cladogram page and added standalone HTML and JSON download links.
4. Retained the earlier simplified tree file for backward compatibility.

## Source bundle counts

The supplied tree JSON declares 618 species tips, comprising 255 amphibians and 363 reptiles, with 30 family labels and 109 genera. These counts were parsed and asserted in tests.

## Verification

- Automated tests: see final run result; all tests should pass before release.
- Tree JSON parses successfully.
- Standalone HTML and JSON are present in the package.
- Production build and live browser testing were not run because Vite dependencies are not installed in this environment.

## Scientific limitation

The supplied tree's README says the higher-level clade backbone is a simplified synthesis. Family/genus groupings are navigation hierarchy and do not establish every species-level evolutionary relationship. The source bundle also flags taxonomic fields and endemicity as unverified. Do not treat this as a publication-ready phylogeny without expert taxonomic review.
