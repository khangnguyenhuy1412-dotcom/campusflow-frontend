# CampusFlow Frontend

Web app for CampusFlow, a marketplace where students give away, exchange and sell items,
signed in with their student email (`*.edu.vn`). It talks to the
[campusflow-backend](../campusflow-backend) Spring Boot API.

## Stack

- React 19 + TypeScript (strict) + Vite
- Tailwind CSS 4
- React Router 7, TanStack Query 5
- React Hook Form + Zod for forms (rules mirror the backend validation)
- Oxlint

## Getting started

Requirements: Node 20+, and the backend running on `http://localhost:8080`.

```bash
npm install
npm run dev        # http://localhost:5173
```

In development Vite proxies `/api`, `/uploads` and `/ws` to the backend, so no CORS setup or
`.env` is needed. To point the proxy at another backend, set the `BACKEND_URL` environment
variable before `npm run dev`.

Verification and password-reset codes are emailed; locally they land in Mailpit
(`http://localhost:8025`, started by the backend's `docker compose`).

| Script            | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Dev server with hot reload           |
| `npm run build`   | Type-check and build into `dist/`    |
| `npm run preview` | Serve the production build           |
| `npm run lint`    | Lint with Oxlint                     |

## Production build

Copy `.env.example` to `.env` and set `VITE_API_URL` to the backend's public URL, then
`npm run build`. Add the site's origin to the backend's allowed CORS origins.

## Project layout

```
src/
  api/         HTTP client (token refresh, errors), endpoint functions, DTO types
  auth/        Auth context, useAuth hook, token storage
  components/  Layout, shared UI, item card, comments
  hooks/       Small reusable hooks
  lib/         Formatting, Vietnamese error messages, Zod schemas
  pages/       One file per route
```

## Security notes

- The access token is kept in memory only; the refresh token is stored in `localStorage` and
  rotated on every refresh (the backend revokes all sessions if an old one is reused).
- On a `401` the client refreshes once and retries; concurrent requests share one refresh.
- Redirects after login only follow same-app paths, so crafted links cannot send users elsewhere.
- User content is rendered as text by React, never as HTML.
