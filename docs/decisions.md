# Decisions — handC frontend

The backend's decisions D1–D15 apply (`handc-backend/docs/decisions.md`). These are specific to the UI.

## Taken on the user's instruction, 2026-12-02

The user asked for the complete rewrite, in the stroke project's architectural and visual pattern.

| #   | Decision                                                                                                                                                                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | Same visual system as the stroke project: navy and white, Source Sans 3 self-hosted, rounded borderless surfaces, no monospace. `tokens.css` and `global.css` are copied from `gepess-stroke-project-frontend`; the base components (`ActionButton`, `Card`, `StatusPill`) are copied and adapted as needed. The wordmark text for this app is "handC". |
| F2  | The repositories stay independent: the series catalog and frame types (`src/domain`) are a copy of the backend's. A shared package is a later decision if they drift.                                                                                                                                                                                   |
| F3  | In development the page and the API share one origin: the dev server forwards `/api/*` to the backend, removing the prefix. No CORS rule is needed.                                                                                                                                                                                                     |
| F4  | The capture is a pure state machine (`src/domain/captureSession.ts`); the Leap link is a port (`Sensor`) with the `leapjs` adapter, so everything but the adapter is tested without hardware.                                                                                                                                                           |

## Capture rules (legacy behaviour kept, defects fixed)

- A run keeps only frames with **exactly one right and one left hand**. The legacy app only counted two hands, so two right hands left the left series empty and broke the upload.
- Losing tracking, or a time that goes backwards, **discards the run and begins again**; the restarts are counted.
- The same sensor time twice is one frame.
- The run length is a parameter (`start` carries the target); 600 is only the default.
- Values are copied from the sensor, never altered: the legacy app pushed the timestamp onto the Leap's own arrays.
- Nothing is sent from the state machine; the screen sends a finished capture with `PUT /captures/:id` and retries safely.

## Screens (taken on the user's instruction, 2026-12-02)

| #   | Decision                                                                                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F5  | The URL holds the view (`/` participants, `/capture/:id`); a small router, no library. Nothing but the sign-in shows until the browser holds a Supabase session.                                                                                                 |
| F6  | The sign-in uses `@supabase/auth-js` with the project's **public** key only (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`); no secret key is ever read. Development uses the stroke project's project (backend D15).                                            |
| F7  | A finished capture gets its id once; "try again" resends the same id, so a retry cannot store it twice. Frames stay on screen until the backend confirms them.                                                                                                   |
| F8  | Forms use `noValidate` (messages are ours, translated, not the browser's) and lock a submit with a ref, not state: two submits in one tick must not register two participants. A `submit` button's `onClick` stays a no-op; the form's `onSubmit` does the work. |
| F9  | The registration form has no name, document or contact field (backend D3); it says so on screen.                                                                                                                                                                 |

Open: the screens were tested with fakes and jsdom. Nothing has been run against a real Leap Motion or a real Supabase project yet.

## Found by running it in a real browser (2026-12-02)

A test with jsdom passed while the page did not even start. A run in Chromium, against the real backend, a local fake Supabase and a local fake Leap service, found:

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F10 | `leapjs` cannot be imported: it requires Node's `events`, which Vite does not give the browser, so the page crashed at start (the production build did not warn). Its own browser bundle (`leap-0.6.4.js`) carries its dependencies but is written to run as a classic `<script>` that sets a global, so `LeapJsSensor` loads it by URL and injects the tag; an ES import of it fails in strict mode. The vendor's version dialog is turned off (`checkVersion: false`): it draws a banner over the page. |
| F11 | Space starts and stops a capture, except where the focused element has its own use for it: a text field, a list or a button. A number field has none, so Space there starts the capture (right after typing the length is when it is wanted).                                                                                                                                                                                                                                                             |

The Leap link reads frames on the browser's animation frame (the `leapjs` default, as in the legacy app), not on each device frame. The same sensor time can therefore arrive twice, which the capture ignores (see the capture rules), and a frame can be missed if the screen is slower than the sensor. Not yet measured against a real device.
