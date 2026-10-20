# Herpetoria v1.11.1 — hotfix review

## Fix
- Removed a duplicate `import React, { useState } from "react";` declaration from `src/ResourcePages.jsx`. The file already imports React and `useState` at its first line, so the second declaration caused Vite's dependency scan and JSX transform to fail with duplicate identifier errors.
- Updated the package version from 1.11.0 to 1.11.1.

## Verification
- `npm test`: 34 tests passed, 0 failed.
- `npm run build`: not run successfully in this environment because Vite is not installed in the extracted project (`vite: not found`).
- Confirmed only one React/useState import remains in `src/ResourcePages.jsx`.

## User action
Extract this version into a new folder, then run `npm install`, `npm run dev`. If the browser is still showing a stale error, stop the old Vite process with Ctrl+C and restart it from the updated `herplog-edit` directory.
