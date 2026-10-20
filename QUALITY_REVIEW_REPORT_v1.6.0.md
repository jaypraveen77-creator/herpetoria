# Herpetoria v1.6.0 — refinement update

## Requested changes

- Converted Life stage, Identification confidence, Habitat, Microhabitat, Behaviour/activity and Weather to native select lists.
- Added `Tadpole` as a life-stage option.
- Reset the document and main-container scroll positions to the top whenever the active view changes, including resource navigation.

## Verification

- `npm test`: 20 tests passed, 0 failed.
- Added regression tests checking that the six metadata fields use native select controls, tadpole is present, and view changes reset scroll position.
- A production build and live browser interaction test were not run in this environment because the project dependencies (including Vite) are not installed locally and package-registry access is unavailable. Therefore, visual/browser behaviour remains to be confirmed after installing dependencies.

## Scope

This is a personal local-first application update. No hosting, authentication, analytics, online data services, synchronisation or community features were added.
