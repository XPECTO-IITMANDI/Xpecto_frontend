# XPECTO Frontend (IIT Mandi TechFest)

React 19 + Vite 8 + React Router 7 + Tailwind 4 + Motion. The public content is loaded from the API so events, workshops, team members, sponsors, and mess options can be managed in a database such as MongoDB.

## Setup
```bash
npm install              # Node >= 20.19, works on Linux, macOS and Windows
cp .env.example .env
npm run dev              # http://localhost:5173
npm run build && npm run preview
```

## Environment variables
| Var | Meaning |
|---|---|
| `VITE_API_URL` | Backend base URL in production. Routes live under `/api`. Leave it **empty** in development: the dev server forwards `/api` and `/uploads` to the backend, so the login cookie works. |
| `VITE_PROXY_TARGET` | Where the dev server forwards to. Defaults to `http://localhost:3000`. |

Restart `npm run dev` after editing `.env`.

## Connecting a MongoDB-backed API
1. In production, set `VITE_API_URL=<backend URL>` before building.
2. Backend must allow CORS for the frontend origin **with credentials** and use an httpOnly session cookie (`SameSite=None; Secure` if the origins are on different sites).
3. All network code is in `src/api.js`; nothing else calls axios/fetch.
4. Uploaded image URLs may be relative (`/static/uploads/a.jpg`); `api.js` prefixes them with `VITE_API_URL` on read and strips on write.
5. Open point: the contract says both `/api/paymentinfo` and `/api/payment-info`. The frontend uses `/api/payment-info` (one line in `api.js`).
6. `POST /api/auth/signup` and `PUT /api/auth/photo` are multipart forms that carry the person's `photo` image. Users and `GET /api/admin/participants` return it as `photoUrl`.
7. `teamMembers` is sent as a JSON string of `[{ "name": "..." }]`. Agree on this shape with the backend.

The API should expose `GET /api/events`, `/api/workshops`, `/api/team`, `/api/sponsors`, and `/api/messoptions`, plus the matching admin create/update/delete endpoints already used by `src/api.js`. MongoDB documents may use either `id` or `_id`; the frontend normalizes both.

Admin participant registration uses `POST /api/admin/registrations` with `{ participantName, participantEmail, participantPhone, college, visitDays, competitions, competitionNames }`. Store these fields on the registration document, set `kind` to `event`, `status` to `approved`, `source` to `admin`, keep `competitions` as an array of event IDs, and keep `competitionNames` as a display snapshot. The admin list endpoint should return these fields.

Campus Ambassador endpoints:
- `POST /api/campus-ambassadors` accepts `name`, `email`, `phone`, `college`, `city`, `course`, `year`, `socialLink`, `reach`, and `motivation`; create a `pending` application and reject duplicate email applications with `409 ALREADY_APPLIED`.
- `GET /api/admin/campus-ambassadors` returns applications for admins.
- `PATCH /api/admin/campus-ambassadors/:id` accepts `{ "status": "approved" | "rejected" }`.
- MongoDB documents should include `status`, `createdAt`, and timestamps, and should be protected by admin authorization on the admin endpoints.

## Replacing assets
- **Team photos, event and sponsor images:** upload them in the Admin tabs (stored by the server).

## Look and layout
- **Background:** `components/GalaxyBackground.jsx`, a star shader behind every page (by React Bits, see `public/react-bits-license.txt`).
- **Header and footer:** `components/GlitchNav.jsx` and `components/FestivalFooter.jsx`.
- **Home page flight:** the three.js scenes in `src/galaxy/`. Model credits are in `public/*-credits.txt`; keep them.
- **Styles:** `src/main.jsx` loads the shared stylesheets in order, so later files override earlier ones.

## Page composition
Hero, stats, About text, sponsor names, contact and team portraits sit directly on the scene; important items (events, workshops, highlights, auth, sponsor titles) use the gold frame (`src/assets/frame.webp`, cut from the supplied reference) for events/auth; workshops, sponsors and highlights are open, box-free layouts. Plain boxed panels remain only in the admin area.

## Structure
`src/api.js` (only network layer) · `context/AuthContext.jsx` · `routes.jsx` (lazy routes, guards) · `components/` (shared UI) · `pages/` (public + `admin/`) · `galaxy/` (3D home page) · `hooks/` · `lib/` · `styles/`.

## Notes
- The admin UI is hidden for non-admins, but **security is the backend's job**. 401 redirects to login, 403 to home.
- The intro (a ship flies past, then the festival title) is the `#dimension-intro` dialog in `index.html`, so it shows before the app loads; `src/galaxy/introFlight.js` draws the ship. It plays when the home page is opened directly and has a Skip button.
- Routes are lazy-loaded, and animations respect `prefers-reduced-motion`.
- `public/galaxy.bin` is no longer used by the site. Model credit (CC BY 4.0): "Need some space?" by Loïc Norgeot; keep this line while the file is here.
