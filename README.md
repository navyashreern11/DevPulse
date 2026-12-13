# DevPulse

DevPulse analyzes JavaScript and TypeScript dependency changes, explains
potentially impacted files, scores change risk, and stores analysis results in
MongoDB without storing submitted source contents.

## Prerequisites

- Node.js 18 or later
- MongoDB running locally

Copy `backend/.env.example` to `backend/.env` if needed and ensure
`MONGODB_URI` points to the `devpulse` database. The backend explicitly selects
that database when connecting.

## Run locally

Install frontend dependencies once:

```sh
npm --prefix frontend install
```

Start the backend in one terminal:

```sh
npm run dev
```

Start the React frontend in another terminal:

```sh
npm --prefix frontend run dev
```

Open the Vite URL shown in the frontend terminal, normally
`http://localhost:5173`.

The analysis form accepts up to 20 files, paths up to 250 characters, source
files up to 32 KB each, and a serialized request up to 90 KB. These limits
keep requests within the backend JSON parser's default body-size limit.

## Verify

```sh
npm test
npm --prefix frontend test -- --run
npm --prefix frontend run build
```

The frontend proxies `/api` requests to the local Express server. See
`docs/analysis-history.md` and `docs/risk-scoring.md` for analysis details.
