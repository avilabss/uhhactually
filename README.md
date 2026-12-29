# uhhactually

[uhhactually.com](https://uhhactually.com): paste something a friend said, and an expert corrects it. Technically true, completely beside the point. Then send them the link.

SvelteKit on Vercel, Postgres, and Claude through Vercel's AI Gateway.

## Running it

Requires Node.js 24 and npm 11.

```bash
npm ci
AI_GATEWAY_API_KEY=... npm run dev   # http://localhost:5173
```

`npm run dev` starts an embedded Postgres in `.data/`, so there is nothing to install. Without a key everything works except new corrections.

| Command               | Purpose                                                                                                           |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npm run verify`      | Types, lint, unit tests and a production build: what CI runs first.                                               |
| `npm run test:e2e`    | The journey in a browser, with a stand-in for the AI. Run `npx playwright install chromium` once first.           |
| `npm run db:generate` | Writes a migration after a change to `src/lib/server/db/schema.ts`. Every deployment runs the new ones by itself. |

## Where things are

- `src/lib/server/corrector.ts`: the experts' voice. The wording was picked by comparing answers blind, so compare again before changing it.
- `src/lib/art.ts`: the paintings and film clips, and the moods the AI picks them by. `scripts/add-clip.sh` makes every file for a clip out of a film; only use films in the public domain, also where their makers are from (70 years after the last of them died), or made by the US government itself. One that it paid someone else to make can still belong to them: find out first. A painting needs `<id>.webp` (640×800) and `<id>-thumb.webp` (160×200) in `src/lib/art/`, and `<id>.jpg` (456×630) in `src/lib/server/cards/`.
- `src/lib/story.ts`: draws the video for stories, in the visitor's browser.
- `src/lib/server/limits.ts` and `DAILY_CORRECTIONS`: how much one address and the whole site can ask for in a day. The second one bounds the AI bill.

## Deploying

The settings are in `.env.example`. On Vercel the AI Gateway needs no key. Give preview deployments their own database: every build migrates the one it's given.

## Taking something down

Three reports from different addresses hide a correction. One that was on the home page is deleted 90 days later, unless it's brought back. To hide one yourself, or bring one back:

```sql
update corrections set hidden_at = now(),
  expires_at = case when published_at is null then expires_at else now() + interval '90 days' end
  where id = '...';
update corrections set hidden_at = null where id = '...';
```
