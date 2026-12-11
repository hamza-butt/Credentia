@AGENTS.md

# CREDENTIA

Verified organisations issue tamper-proof documents to a person's email. The person shares one or more
documents via an expiring URL; the viewing company sees four checks and a view-only, watermarked render.
MVP for a live pitch at Politehnica University of Timișoara (UPT). **Full spec: [docs/SPEC.md](docs/SPEC.md)**
(section numbers below refer to it). Read it before starting a phase.

## Working agreement

- Build in the 8 phases of SPEC section 10. After each phase: stop, say what was built, how to run and test it,
  what is not done, and wait for the user's OK. `npm test` and `npm run e2e` must pass before a phase is done.
- Do not commit unless the user asks.

## Decisions (agreed with the user, override the spec where they differ)

- Supabase runs **locally** in Docker (`npm run db:start`), not hosted. Kept the stable stack, not the experimental one.
- The hackathon credential `CRED-UPT-HACK-2026-1043` is issued with the **seed run date** (never a future date).
- Trust strip on `/s/[token]` says "Checked by CREDENTIA" (checks run on the server); "in your browser" only on `/check`.
- Email confirmation is ON (ownership = confirmed email). Seed users are created pre-confirmed. Local mail: Mailpit :54324.
- Google button shows only when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.
- Watermark date = the date the page is viewed.
- Extra dependency `@napi-rs/canvas` (needed by pdfjs-dist to render in Node). No `@vitejs/plugin-react` /
  `vite-tsconfig-paths`: Vite 8 `resolve.tsconfigPaths` is used.
- context7 may be unavailable; then use docs in `node_modules` (Next.js: `node_modules/next/dist/docs/`).
- Extra dependency `@pdf-lib/fontkit`: the PDF standard fonts cannot encode "ș", so PDFs embed Liberation Sans
  (shipped in `pdfjs-dist/standard_fonts`). pdfjs-dist and @napi-rs/canvas are `serverExternalPackages`.
- The verification tag band is added *below* each page (page grows 54 pt), so it never covers content.
- Watermark is drawn into the PNG on the server (the real protection). The viewer's CSS overlay is off on `/s/[token]`
  (two offset layers looked cluttered); it stays for the sample page on `/design`.
- `KeyWrapper.wrap(secret, context)`: the context (credential ID / organisation ID) is AES-GCM AAD, so a wrapped
  key cannot be moved to another row.
- Use cases register/approve organisation, issue, revoke and create share were written in phase 4 (the seed must use
  the real issue use case); phases 5-6 add their routes and pages.
- One organisation per account (`organisations.owner_user_id` unique). Ledger hashes are computed in the app; the
  unique `prev_hash` stops forks (append retries). `reset_demo_data()` / `account_exists()` are service-role-only RPCs.
- Seed refuses a non-local Supabase unless `SEED_ALLOW_REMOTE=yes`. It deletes every auth user whose email ends in
  `.demo`. Max Weber's password is `Demo-Max-2026!`. The demo share URL is printed and also stored as an outbox email
  to `hr@xyz-gmbh.demo` (the home page's company card will read it from there).
- Scripts that import `src/` run with `tsx --conditions=react-server` so `server-only` resolves to its empty module.
- Auth (sign in, sign up, demo one-click sign in, callback) was built in phase 5. `src/proxy.ts` refreshes the session but
  skips `/api` (routes read the session themselves). Non-GET API routes reject a foreign `Origin` (403).
- Extra route `POST /api/org/preview` (not in the spec): page count and first-page thumbnail for the issue form.
- The issue progress steps are timed on the client; the server does all steps in one request.
- The Supabase session client calls `await io()` after `cookies()`: it reads the clock, which Cache Components forbids
  in the prerendered shell.
- Example placeholders start with "e.g." so they are not mistaken for filled-in values.
- Phase 6: revoked documents stay on My documents (Revoked badge, Download copy only; they cannot be selected or shared).
  Download copy re-checks the decrypted file against its fingerprint and is fetched by script, so errors become toasts.
  Cancelling a share twice is harmless; cancelling an expired one is 409. `/me/shares` cannot show a URL again (only the
  token hash is stored), and says so. `src/app/error.tsx` is the error state for every page.
- Phase 7: `/check` sends only the SHA-256 (computed in the browser); the checks run on the server, so its trust strip
  says "Fingerprinted in your browser". A check by ID (QR) does not run check 3 (shown as a dash). `/check` never shows
  the holder; `/s/[token]` shows the holder's name. Shared documents are listed oldest first. Every page view and
  `GET /api/share/[token]` counts as an open. Each check re-hashes the whole ledger chain (shortcut, fine at demo scale).
- Phase 8: the home page's company card reads the newest `/s/` link emailed to `hr@xyz-gmbh.demo` from the outbox.
  `tests/e2e/demo.spec.ts` is the pitch script and changes data, so `design-review.spec.ts` reseeds in `beforeAll`.
  The final design screenshots are in `design-review/`.
- Demo data (user's request): holder Hamza Butt (`hamza.butt@gmail.demo`); Hochschule Fulda (`hs-fulda.de`, IDs `CRED-HSFU-…`)
  issues the MSc Global Software Development and German B1 certificate; UPT issues the hackathon award; Deutsche Bank AG
  (`db.com`, `CRED-DB-…`) issues the experience letter. XYZ GmbH stays the viewing company. Fulda revokes the MSc in the demo.
- `route()` calls `unstable_rethrow` first in its catch, so Next's build-time "this GET is dynamic" signal is not logged as a 500.

## Progress

- [x] Phase 1 Setup (Next 16.5, Tailwind 4, shadcn base-nova, Vitest 5, Playwright, folders, env, keys script)
- [x] Phase 2 Design system (tokens, fonts, signature components, /design page)
- [x] Phase 3 Domain + crypto + PDF
- [x] Phase 4 Database + seed
- [x] Phase 5 Organisation flow
- [x] Phase 6 User flow
- [x] Phase 7 Company flow
- [ ] Phase 8 Polish + demo

## Commands

- `npm run db:start` / `db:stop` / `db:reset`: local Supabase (Docker). `db:reset` re-applies migrations.
- `npm run keys`: print a new `MASTER_KEY` for `.env.local`.
- `npm run seed`: clear and recreate all demo data (safe to re-run). `npm run db:types`: regenerate DB types after a migration.
- `npm run dev`, `npm run build`, `npm test` (Vitest), `npm run e2e` (Playwright), `npm run typecheck`.

## Architecture (dependency rule: inner layers never import outer layers)

- `src/domain`: pure TypeScript. Entities, value objects, domain errors, ports (interfaces). No framework, no I/O.
- `src/application`: one use case per file. Depends only on `domain`. Holds all business rules and authorisation.
- `src/infrastructure`: implements ports. The ONLY place that imports Supabase, `node:crypto`, `jose`, pdf-lib,
  pdfjs, `@napi-rs/canvas` or the file system. Every file starts with `import "server-only"`.
- `src/composition/container.ts`: wires use cases to real adapters. Server only.
- `src/app`: pages and route handlers. Route handlers are thin: zod parse → one use case → map result or
  domain error to HTTP (errors mapped in one place, shape `{ error: { code, message } }`).
- `src/components/ui`: shadcn components, left untouched. `features/`: small single-purpose feature components.
  `layout/`: header, page shell. No business logic in components; Server Components by default,
  `"use client"` only for forms, dialogs, selection list, drop zone, viewer.
- Tests: `tests/unit` uses in-memory fakes of the ports (no network, no DB). `tests/e2e` is the demo script.

## Security rules

- `SUPABASE_SERVICE_ROLE_KEY` and `MASTER_KEY` are read only in `infrastructure/` and `composition/`.
- All tables have RLS on with no public policies; the server uses the service role and use cases authorise.
- Organisation private keys and file keys are stored only wrapped with `MASTER_KEY`; unwrapped in memory only.
- Share tokens: only `sha256(token)` is stored; compare in constant time. The token is returned once.
- The company view never exposes a PDF URL; only watermarked PNG pages while the share is valid.
- Credential ownership = signed-in, confirmed email equals `holder_email` (lower-cased, trimmed).

## Design rules (section 7a of the spec)

- Use only tokens from `src/styles/tokens.css` (colour, type, spacing, radius). No raw hex in components.
- Ink #0F1B2D, Slate #56606E, Line #E3E7EE, Canvas #F6F7FA, Surface #FFF, Brand #087F5B (hover #066B4C, tint #E6F7F1).
  Status: verified #1E7B3A/#E8F7EC, not genuine #B42318/#FDECEA, revoked #B54708/#FEF3E2, expired #4A5563/#EEF0F3.
- Inter (UI), Space Grotesk (headings, big numbers), Fraunces (certificate title and holder only), monospace for IDs.
- Scale 12/14/16/20/24/32/48; spacing 8/12/16/24/32/48/64; max width 1120 px; radius 10 controls, 16 cards, 24 hero.
- 1 px borders preferred over shadows; at most one soft shadow. lucide icons 1.5 stroke, 16/20 px, with labels.
- Motion 150–250 ms ease-out, respect `prefers-reduced-motion`. WCAG AA contrast, 44 px touch targets.
- No emoji, no stock gradients, no default-grey template look. Every data view has loading, empty and error states.
- Design gate per UI phase: Playwright screenshots at 1440 and 375 px into `design-review/`, critique, fix, re-shoot.
  Add each new page to `tests/e2e/design-review.spec.ts`. `/design` shows every feature component in its states.
- The default Tailwind palette, type scale and shadows are removed (`globals.css`): only token classes exist
  (`text-ink`, `bg-brand-tint`, `text-xs`..`text-3xl` = 12..48, `rounded-lg/xl/2xl` = 10/16/24, `shadow-md` = the one shadow).
- shadcn controls default to 32 px: use `size="lg"` on buttons and `h-10` on inputs/selects in forms. 44 px touch
  targets on touch screens come from a `pointer: coarse` rule in `globals.css`, not from editing `ui/`.
- Small caps are set as `uppercase text-xs tracking-[0.08em]` (Inter has no real small caps).
