# CLAUDE.md

handC console — UI. Rewrite of the legacy Laravel + Vue app, following the stroke
project's visual and architectural pattern. The backend repository (`handc-backend`)
holds the decisions: read its `docs/decisions.md` first; this repo's own are in
`docs/decisions.md`.

- English everywhere in code, comments, commits and docs. Therapist-facing text lives in
  `src/i18n` (pt-BR default, en) and is never hardcoded.
- Strict TypeScript with `noUncheckedIndexedAccess`; no `any`; JSDoc on every exported symbol.
- No colour, radius, shadow or spacing in a component: tokens only (`src/styles/tokens.css`,
  enforced by `npm run lint:css`). Visual language: `docs/console/visual-reference.md` of the stroke project.
- Business rules are pure functions in `src/domain`, tested; the clock and the sensor are injected.
- Conventional commits. Run `npm run verify` before every commit.
- Participant data and capture files are never committed.
