# Resume database

Data for the configurable resume at <https://rishisingh.in/resume.html>. The page fetches these files at runtime through jsDelivr:

`https://cdn.jsdelivr.net/gh/rishi-singh26/Portfolio@database/database/resumes/<file>.json`

## Files

| File | Purpose |
|---|---|
| `resumes/index.json` | Selects the active version: `{ "version": "<name>", "selectedAt": "YYYY-MM-DD" }`. |
| `resumes/<name>.json` | One resume version. `<name>` matches `^[a-z0-9-]+$`. |
| `resumes/resume.schema.json` | JSON Schema. Every version file points to it via `$schema` for editor validation. |
| `purge-cache.sh` | Purges jsDelivr's cache after a push. |

## Default behaviour

If `index.json` is missing, empty, or has `"version": null`, the page keeps its hardcoded resume. The same happens if the selected file cannot be loaded or is invalid.

## Add a version

1. Copy `resumes/default.json` to `resumes/<name>.json` and edit it.
2. Commit and push to the `database` branch.

## Switch version

1. Set `version` and `selectedAt` in `resumes/index.json`. Set `version` to `null` to go back to the default.
2. Commit and push.
3. Run `./database/purge-cache.sh` (jsDelivr caches branch URLs for hours otherwise).

## Date format

`start`, `end` and certification `date` use `YYYY-MM`. An experience `end` of `null` renders as "Present".
