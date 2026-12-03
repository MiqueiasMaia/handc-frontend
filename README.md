# handc-frontend

UI of the handC console. React 19 + Vite. See `CLAUDE.md` and `docs/decisions.md`. **To run it with the backend, see `handc-backend/docs/running.md`.**

    npm ci && npm run verify
    cp .env.example .env.local   # the Supabase project address and public key
    npm run dev                  # forwards /api to http://127.0.0.1:3000 (BACKEND_URL to change)
