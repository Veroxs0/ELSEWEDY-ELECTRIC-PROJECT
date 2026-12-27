# SWEDEC AI frontend

React and Vite interface for the transformer engineering workspace.

## Run locally

```sh
npm ci
npm run dev
```

The API defaults to `http://127.0.0.1:8000`. Set `VITE_API_BASE_URL` in a local environment file to use another address.

## Checks

```sh
npm run lint
npm test
npm run build
```

## Structure

- `src/pages` contains routed pages and their styles.
- `src/components` contains shared UI and 3D viewers.
- `src/components/dashboard` and `src/components/engineer` contain workspace layouts.
- `src/services` contains API requests and presentation data helpers.
- `src/theme.css`, `src/home-atmosphere.css` and `src/hologram.css` hold shared theme and visual effects.
