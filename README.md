# XPECTO Frontend (IIT Mandi TechFest)

React 19 + Vite 8 + React Router 7 + Tailwind 4 + three.js. The public content is loaded from the API so events, workshops, team members, sponsors, and mess options can be managed in a database such as MongoDB.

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

Admin participant registration uses `POST /api/admin/registrations` with `{ participantName, participantEmail, participantPhone, college, visitDays, competitions }`, where `competitions` is an array of event IDs and the email belongs to an existing account. It saves one approved registration per event, each with the typed name, phone, college and days, and returns `{ participantName, registrations }`. If any of the events can't be registered, none are saved.

Admins decide registrations with `POST /api/admin/registrations/:id/:action`: `approve` or `reject` a pending one, or `revoke` an approved one. Revoked registrations are stored as `rejected`, so the person can register again.

Campus Ambassador endpoints:
- `POST /api/campus-ambassadors` accepts `name`, `email`, `phone`, `college`, `city`, `course`, `year`, `socialLink`, `reach`, and `motivation`; create a `pending` application and reject duplicate email applications with `409 ALREADY_APPLIED`.
- `GET /api/admin/campus-ambassadors` returns applications for admins.
- `PATCH /api/admin/campus-ambassadors/:id` accepts `{ "status": "approved" | "rejected" }`.
- MongoDB documents should include `status`, `createdAt`, and timestamps, and should be protected by admin authorization on the admin endpoints.

## Replacing assets
- **Team photos, event and sponsor images:** upload them in the Admin tabs (stored by the server).

## Look and layout
The festival is an island village seen like a base-building game, but filmed: every page is a building in it, with real light, recorded human movement and photographed surfaces. No Supercell logos, characters or fonts are used.

- **The story:** one tale joins every page. The great lamp of Kamand has gone out, and each of the 14 places holds one of its sparks. Barfi, a snow leopard cub, tells a chapter on every page and points to the next one. `src/story.js` has all the words, `components/Story.jsx` the pieces shown on the pages, and `context/StoryContext.jsx` remembers the sparks in the visitor's browser (`sparks` in local storage), not on the server. Sparks found on other pages fly to the lamp on the home page (`village/sparks.js`, `village/lamp.js`), and the last one lights it (`village/Finale.jsx`). To see that ending again, delete `sparks` in the browser's local storage and catch them all. The trail of all chapters is `village/Trail.jsx`. The tale has three acts: the dark (the fest can't begin without the lamp), the storm (it grows while the lamp is dark and the valley stops making things, and a photo shows that Barfi, climbing the lamp, let it in), and the light (the last spark is the visitor, at the gate).
- **Resemblance to the campus:** the valley, the river with its steel bridge, the hostels on the slopes, the round academic tower and the lake with its temple follow the Kamand campus and its surroundings freely, not to scale. They are in `tools/blender/land.py` and `buildings.py`. The real map is on the map page.
- **Village (home page):** `src/village/`. `destinations.js` lists the buildings (position, colour, page). `VillageHud.jsx` is the game-style frame around the 3D view: sign in, dates, the day and night switch, and the main buttons. It stands in for the header until you scroll past the village.
- **Day and night:** the site follows the clock in Mandi (night from 6 pm to 6 am) until a visitor uses the switch, which lasts for that visit. A script in `index.html` decides before anything is drawn, and `context/SkyContext.jsx` keeps it in `data-sky` on the page. In the 3D view, `world.js` fades between the light baked for day and for night, and `night.js` adds the lanterns, glow and fireworks.
- **During the fest:** `context/LiveContext.jsx` works out what is on from the start and end times of events, workshops and pronites, and fetches events again every minute. The building of anything running lights up (`village/beacons.js`), and `village/LiveBoard.jsx` lists what is on and what is next. So the times in Admin must be right.
- **Results:** entered in Admin → Results, public at once. They show on `/results`, the event and the home page, with a medal table by college (`live.js`), and visitors on the home page get fireworks over the arena.
- **Trying it before the fest:** open `/?preview`, or a moment of your choice in Indian time such as `/?preview=2027-02-21T19:30`. It changes only what that visitor sees.
- **Home page story:** `pages/About.jsx`. Its day-by-day schedule (`components/Programme.jsx`) is built from the start times of events, workshops and pronites, so it needs no separate upkeep.
- **3D models:** all are made with Blender, by the scripts in `tools/blender/` (its README says how to change something and names the sources). `village/island.js` loads the finished files from `public/village/world/`. `still.js` draws the buildings, `land.js` the ground and water, `forest.js` the plants, `crowd.js` the people, `fire.js` flames and smoke, and `lively.js` whatever turns or swings. The light on them was calculated in Blender, so they look like the renders and stay fast. `post.js` adds the glow, depth of field, colours and grain of a film on larger screens. `stage.js` runs the camera, dragging and tapping, and lowers the quality on slow machines.
- **Loading:** the poster shows until the island is ready. `village/island.js` loads the island in three waves: what the first view needs (`village/first.js`, asked for in `index.html` before the app has even started), then the ship, the bumps and the prints, and last, on computers, the finer people and the sharper surfaces. In all that is about 11 MB on a computer and 3.5 MB on a phone. `unpacker.js` unpacks the files in workers, `warm.js` gets the graphics card ready before the opening, `pour.js` hands it big pictures in small pieces, and `pace.js` lets the page breathe in between, so that nothing freezes. The first wave waits for the poster (or two seconds), and the code for the island is asked for at low priority, so on a slow phone the first picture isn't held up; the trail under the island isn't drawn while the loading screen is open, so its pictures wait too.
- **Slow devices:** `village/stage.js` draws fewer pixels when a picture takes too long. If that isn't enough, the village holds still. Without a graphics card, or where the 3D view fails, the poster stays and its buildings can still be opened.
- **Comfort:** visitors can turn off movement and fine details and set the volume (`components/Comfort.jsx`, in the Places menu and the footer), or enter calmly from the opening screen. The choices are kept in their browser. `context/MotionContext.jsx` puts `data-motion` on the page, so in CSS use `[data-motion=calm]` and not a media query. It starts from the device's own setting for reduced motion.
- **Header, tab bar and footer:** `components/SiteHeader.jsx` (the tab bar shows on phones) and `components/FestivalFooter.jsx`.
- **What moves on the island:** `village/weather.js` has the wind, cloud shadows, birds, balloons, petals and fireflies. `village/crowd.js` moves the visitors with recorded human movement: they walk the paths, dance the nati round the fire, cheer at the stage, sit and talk. The camera's sway and lean towards the mouse are in `village/stage.js`. All of it stops with `prefers-reduced-motion`, and on machines too slow to draw it.
- **Opening film:** the first time in a visit, four shots tell the start of the story: the ship at sea, the dancers, the dark lamp, and up over the hall until the whole island is in view. The shots are in `village/camera.js` (`FILM`, and `UPRIGHT` for phones), and the sky in `village/sky.js`. It is framed like a film, 2.39:1, with titles in the lower bar (`CREDITS` in `village/VillageStage.jsx`), and it lands with a flash of light and a shake of the camera (`quake` in `village/stage.js`). `village/post.js` gives the picture its film look: the glow, a little colour fringing at the edges, horizontal streaks from bright lamps at night, and a stronger grade while the film plays. Later visits to the home page get a short swoop instead.
- **Tour:** `village/Tour.jsx` stops at the lamp and seven buildings, and tells what each is for, with the real numbers from the API. It opens from the Tour button, or straight away at `/?tour`, which is handy on a big screen or in a talk. `STAND` in `camera.js` says from which side each building is seen best.
- **Tapping the island:** `village/pokes.js` has the splashes, sand and leaves.
- **Sound:** every sound and both pieces of music are made in code when the page runs, so there are no sound files. `sound/instruments.js` has the instruments, `effects.js` the effects, `music.js` the day and night tunes, and `engine.js` plays them. The score is a film score for a techfest in the hills: an orchestra (string ostinato, horns, the big low brass hit, choir, organ, piano and taiko) with the machines of the fest (a synth arpeggio, ticking clocks, digital blips) and Himachal (a bansuri and the dhol rhythm of the nati). Both tunes are 16 bars in D minor at 96 beats a minute, built on one theme; the night one is the same tale with an organ and a quieter pulse. The opening film has its own cue, `overture`, timed to its cuts, and the score starts from its first bar when the film lands; `ignite` plays when the lamp is lit. `sound/studio.js` renders everything ahead of time and adds the room: a courtyard for small sounds, a concert hall for the score (put on in one pass, so the loops still join without a seam). To hear and measure every piece alone, open `/tools/score.html` while `npm run dev` runs. `context/SoundContext.jsx` decides when: only after the visitor chose "Enter the island" or used the switch, never on the admin and check-in pages, and it stops while the tab is hidden. Give a button its own sound with `data-sound="name"`.
- **Clouds:** the pictures in `public/village/clouds/` are rendered with `tools/blender/clouds.py`, which follows sunlight through real volumes of mist. `context/CloudContext.jsx` flies through a bank of them between the village and a page, `village/clouds.js` puts them round the island, along the horizon and in front of the camera as the island opens, and rows of them drift by behind every page.
- **Card pictures:** events and workshops without their own photo get a model chosen by words in their name and category. The words are in `village/cardArt.js` and the models in `tools/blender/stills.py`.
- **Pictures in `public/village/`:** renders of the same models: buildings, `cards/`, the page banners in `scenes/` (and `scenes/night/`), the valley behind every page (`valley-day.webp`, `valley-night.webp`) and Barfi's portrait, all from `tools/blender/stills.py` and `barfi.py`. `poster.webp` and `poster-night.webp` (shown while the 3D view loads, or without WebGL) are photographs of the running village: after a change, run `npm run dev`, open `/tools/art.html` in Chrome and save them again. `wood.webp` and `weave.svg` are the frames and the woven border.
- **Picture shown with shared links:** `public/share.jpg`, with the name, dates and venue drawn in. If they change, make it again at `/tools/art.html#share`. Its address is in `index.html`.
- **Fonts:** Lilita One for headings and buttons, Nunito for text. Both are served from `public/fonts/` (SIL Open Font License, see `LICENSES.txt` there) and declared in `index.html`. `nunito-rupee.woff2` holds only the ₹ sign, cut from `nunito-ext.woff2` with `pyftsubset nunito-ext.woff2 --unicodes=U+20B9 --flavor=woff2 --layout-features='*'`, so a page with prize money doesn't load all the Latin extras.

## Styles
- `styles/tokens.css` holds the colours, fonts and outlined lettering. Start there to change the look.
- `styles/theme.css` has the shared pieces: `.btn` (green by default, plus `.btn-gold`, `.btn-blue`, `.btn-red`), `.panel` (parchment in a wooden frame), `.chip`, `.field`, tables and dialogs.
- `styles/layout.css` has the header, page banner, footer and clouds; the other files belong to one page or component each.
- `prerender.mjs` copies `tokens.css`, `layout.css`, `village.css` and `story.css` into the built home page, so keep those four plain CSS without imports.

## Structure
`src/api.js` (only network layer) · `context/` (session, festival data, day and night, sound, clouds, story) · `routes.jsx` (lazy routes, guards) · `components/` (shared UI) · `pages/` (public + `admin/`) · `village/` (3D home page) · `sound/` (effects and music) · `hooks/` · `lib/` · `styles/`.

## Showing it to others from your own computer
Run the backend with `HOST=127.0.0.1 COOKIE_SECURE=true`, then:
```bash
npm run build
PORT=4173 BACKEND_URL=http://127.0.0.1:3000 npm start
cloudflared tunnel --url http://127.0.0.1:4173     # prints a public https address
```
The address works while these programs run and changes with every start. It shows your own database, and the admin sign-in too, so use a strong admin password.

## Notes
- The admin UI is hidden for non-admins, but **security is the backend's job**. 401 redirects to login, 403 to home.
- The loading screen is the `#loading-screen` dialog in `index.html`, so it shows before the app loads. It appears when the home page is opened directly. Once the village is ready, or after fourteen seconds on a slow connection, it asks whether to enter with sound, and goes in without after nine more. Visitors who turned the sound off before aren't asked.
- Routes are lazy-loaded, and animations respect `prefers-reduced-motion` and the visitor's own choice.
- `npm run build` also writes compressed copies (`.br`, `.gz`) of the page, styles, scripts and other text files, and `serve.mjs` sends them. If another host serves `dist`, turn on compression there. `serve.mjs` also keeps the files it sends in memory (up to 96 MB, checked against the disk each time), and sends a `Link` header naming the fonts and styles with every page, which Cloudflare can turn into early hints.
- Pointing at a link, or moving to it with the keyboard, starts loading that page's code and banner (`context/CloudContext.jsx`), so it is usually ready by the time the clouds part. Not when the browser asks to save data.
