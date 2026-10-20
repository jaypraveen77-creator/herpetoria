# Herpetoria v1.12.0 — quality review

## Changes
- Normalised the `Ophiophagus kalinga` IUCN display value from `VU (as O. hannah complex)` to `VU`.
- Place search requests English-language Nominatim results; selecting a result fills the locality, latitude and longitude together.
- Simplified observation-log cards by removing habitat, microhabitat, weather and temperature metadata from the list view. These remain available in record details.
- Added group, family, genus and IUCN-status filters to Field Reference plus reset controls.
- Replaced missing/not-documented placeholders in Field Reference with `-`.
- Made resource image and cladogram paths respect Vite's configured base URL; confirmed required assets exist in `public/images/resources/` and `public/resources/`.

## Validation
Automated tests and a production build should be run in an environment with project dependencies installed. Asset presence and source edits were checked in this workspace; no live browser test is claimed here.
