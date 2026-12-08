## Contextboard

This repo contains a Node API in `api/` and a Vite React app in `web/`.

### Render deploy

1. Create a new Render Blueprint and point it at this repo.
2. Render will read `render.yaml` and create:
   - `contextboard-api` (Node API)
   - `contextboard-web` (static site)
   - `contextboard-db` (Postgres)
3. In the Render dashboard, add any optional object storage env vars
   to `contextboard-api` if you want uploads (S3/R2).

### Windows 10 or newer

This runs Contextboard on the PC. It uses a local SQLite database, so PostgreSQL is not required.

1. Install Node.js 20 or newer from https://nodejs.org/ (the Windows installer).
2. Double-click `windows/Start-Contextboard.bat`.
3. Microsoft Edge or Chrome opens at http://127.0.0.1:3000.

The database and uploaded files are stored in `%LOCALAPPDATA%\Contextboard`. The first account you create on that screen can use any email. Close the command window to stop the app.

Windows 10 and Windows 11 are both supported. The Capture thread steps in the app follow Edge and Chrome on Windows (Ctrl+Shift+B for the favorites bar).

### Local dev

1. Copy env templates:
   - `cp api/.env.example api/.env`
   - `cp web/.env.example web/.env`
2. Start the API:
   - `cd api && npm install`
   - `npx prisma migrate dev`
   - `npm run dev`
3. Start the web app:
   - `cd web && npm install`
   - `npm run dev`
