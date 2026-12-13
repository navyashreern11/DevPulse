# DevPulse frontend

The frontend is a React application built with Vite. It calls the existing
Express API through Vite's `/api` development proxy; the backend remains a
separate process.

## Requirements

- Node.js 18 or later
- MongoDB running locally, with the backend `.env` configured for the
  `devpulse` database

## Start the application

From the repository root, install frontend packages once:

```sh
npm --prefix frontend install
```

In the first terminal, start the backend:

```sh
npm run dev
```

In a second terminal, start Vite:

```sh
npm --prefix frontend run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The
development server proxies API requests to `http://localhost:5000`.

Analysis snapshots are limited to 20 files, 250 characters per path, 32 KB per
file, and 90 KB for the serialized request.

## Tests and production build

Run backend tests from the repository root:

```sh
npm test
```

Run frontend tests and build:

```sh
npm --prefix frontend test -- --run
npm --prefix frontend run build
```
