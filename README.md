# HOZIANA (web app)

A Next.js chat app that runs HOZIANA — the multi-domain assistant (health,
farming, trading, coding/UI, visuals, ideas) — via the Claude API, with
streaming responses, a password gate, and basic rate limiting. Deployable
on Vercel.

This is separate from `.claude/agents/hoziana.md`, which only works inside
Claude Code. This app calls the Claude API directly, so it runs anywhere,
for anyone, with no Claude Code involved. The behavior rules live in
`lib/hoziana-system-prompt.ts` — keep the two in sync if you revise one.

## Features

- **Streaming** — replies render token-by-token (`app/api/chat/route.ts`
  uses `anthropic.messages.stream`, the page reads the response body as a
  stream).
- **Password gate** — set `ACCESS_PASSWORD` and the whole app redirects to
  `/login` until the right password is entered (`middleware.ts`,
  `lib/auth.ts`). Leave it unset for open local dev. This is a shared
  password, not per-user accounts — enough to keep a personal or
  small-team link from being wide open, not enterprise auth.
- **Rate limiting** — `lib/rate-limit.ts` caps each IP at 15 requests/minute
  by default. It's in-memory, so it resets whenever a serverless instance
  recycles and only limits requests landing on the same warm instance —
  good enough to stop accidental abuse, not a hard guarantee under real
  load. If you need an actual guarantee, swap it for Upstash Redis +
  `@upstash/ratelimit`; the call site in `app/api/chat/route.ts` is the
  only place that needs to change.

## 1. Run it locally first (recommended)

```bash
npm install
cp .env.example .env.local
# edit .env.local — paste a real ANTHROPIC_API_KEY
# (leave ACCESS_PASSWORD blank for now to skip the login screen locally)
npm run dev
```

Open http://localhost:3000 and confirm it answers and streams before
deploying. Then try setting `ACCESS_PASSWORD` in `.env.local`, restart,
and confirm the `/login` redirect works too.

## 2. Push to GitHub

```bash
git init -q            # skip if already a repo
git add -A
git commit -m "HOZIANA web app"
git branch -M main
git remote add origin https://github.com/<your-username>/hoziana-app.git
git push -u origin main
```

## 3. Deploy on Vercel

**Option A — dashboard**
1. https://vercel.com/new → import the `hoziana-app` repo
2. Framework preset: auto-detected as **Next.js**, leave defaults
3. Environment Variables:
   - `ANTHROPIC_API_KEY` — required
   - `ACCESS_PASSWORD` — set this before sharing the link with anyone
   - `AUTH_SECRET` — any random string (e.g. `openssl rand -hex 32`)
4. **Deploy**

**Option B — CLI**
```bash
npm i -g vercel
vercel login
vercel
vercel env add ANTHROPIC_API_KEY production
vercel env add ACCESS_PASSWORD production
vercel env add AUTH_SECRET production
vercel --prod
```

Your Anthropic key and the password check both run server-side — neither
reaches the browser.

## 4. After it's live

- **Custom domain:** Project → Settings → Domains.
- **Rotate credentials** if ever exposed: revoke the Anthropic key in the
  console, change `ACCESS_PASSWORD`/`AUTH_SECRET`, redeploy.
- **Real rate limiting at scale:** see the note under Features above.
- **Multiple users with separate logins:** the current gate is one shared
  password for everyone; swap in a real auth provider (e.g. NextAuth,
  Clerk) if you need per-user accounts or audit trails later.

## Project structure

```
middleware.ts                   Auth gate (redirects to /login)
app/
  api/chat/route.ts             Streams Claude's reply, rate-limited
  api/login/route.ts            Checks password, sets auth cookie
  api/logout/route.ts           Clears auth cookie
  login/page.tsx                Password form
  layout.tsx
  page.tsx                      Chat UI
lib/
  hoziana-system-prompt.ts      HOZIANA's behavior rules (system prompt)
  auth.ts                       Password-check / cookie-token logic
  rate-limit.ts                 In-memory per-IP rate limiter
```
