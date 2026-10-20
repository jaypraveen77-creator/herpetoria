# Herpetoria v1.7.0 — Educational Resources Update

Date: 20 October 2026

## Delivered

- Replaced the short glossary with 157 terms from the supplied *Herpetology and Ecology Glossary*, grouped into its 10 sections.
- Added search and section filtering, retained the source glossary's general fieldwork guidance, and included its reference links.
- Added local illustrative wildlife imagery to Ethical herping and Photography for identification.
- Added explicit notices that the illustrative generated images are not verified species records and must not be used as diagnostic evidence.
- Kept image assets bundled locally; no image-hosting service or remote image request is needed.

## Verification performed

- `npm test`: 22 tests passed, 0 failed.
- The new tests verify glossary term coverage and categories, local image asset existence, and image disclaimers.
- A production build and live browser test were not run because Vite is not installed in the available environment. The previous end-to-end testing limitation therefore remains.

## Scope

This is a local-first personal field journal update. No authentication, hosting, analytics, synchronisation or community features were added.
