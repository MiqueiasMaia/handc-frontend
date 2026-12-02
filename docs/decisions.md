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
