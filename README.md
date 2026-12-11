# CREDENTIA

Verified organisations issue tamper-proof documents to a person's email. The person shares one or more of them
with an expiring URL. The company that opens it sees four checks and a view-only, watermarked copy, and it needs
no account.

This is an MVP for a live pitch at Politehnica University of Timișoara. The full specification is in
[docs/SPEC.md](docs/SPEC.md), and the agreed decisions are in [CLAUDE.md](CLAUDE.md).

## Setup

You need Node.js 24 and Docker. The Supabase CLI is installed as a dev dependency.

```bash
npm install
npm run db:start          # local Supabase in Docker; applies the migrations in supabase/migrations
cp .env.example .env.local
npx supabase status       # copy the API URL, anon key and service_role key into .env.local
npm run keys              # prints a MASTER_KEY; paste it into .env.local
npm run seed              # demo organisations, accounts, documents and a shared URL
npm run dev               # http://localhost:3000
```

- **Email:** the app never sends real email. Every message it would send appears at
  [localhost:3000/demo/outbox](http://localhost:3000/demo/outbox). Supabase's own sign-up confirmation emails go to
  Mailpit at [localhost:54324](http://localhost:54324).
- **Re-applying migrations:** run `npm run db:reset`, then `npm run seed`.
- **Hosted Supabase project instead of Docker:**
  1. Create a project.
  2. Run `npx supabase link --project-ref <ref>` and `npx supabase db push` to apply the migrations.
  3. Put the project URL and keys in `.env.local`.
  4. Seed with `SEED_ALLOW_REMOTE=yes npm run seed`. The seed refuses non-local databases without this, because
     it deletes all demo data first.
- **Google sign-in:** optional. Set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`, add the OAuth client ID and secret to
  `.env.local`, and enable Google in `supabase/config.jsonc`.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Trust authority | `trust@credentia.demo` | `Demo-Trust-2026!` |
| University (Hochschule Fulda, verified) | `registrar@hs-fulda.demo` | `Demo-Fulda-2026!` |
| University (UPT, verified) | `registrar@upt.demo` | `Demo-UPT-2026!` |
| Company issuer (Deutsche Bank, verified) | `hr@deutschebank.demo` | `Demo-Bank-2026!` |
| Training provider (Coding Academy, pending) | `office@academy.demo` | `Demo-Academy-2026!` |
| Student (Hamza Butt) | `hamza.butt@gmail.demo` | `Demo-Hamza-2026!` |
| Second holder (Max Weber) | `max.weber@gmail.demo` | `Demo-Max-2026!` |

You don't need the passwords for the demo: the home page and `/login` have one-click buttons for each role. The
viewing company (XYZ GmbH) has no account; its card on the home page opens the demo URL.

## The 3-minute demo

Run `npm run seed` just before the pitch, so the demo starts from a clean state.

1. **Trust authority (20 s).** On the home page, sign in as the trust authority. Timișoara Coding Academy is waiting.
   Point out the warning that its contact email is not at its domain, then click **Approve**: the academy now has its
   own digital stamp.
2. **University issues (40 s).** Back on the home page, sign in as UPT.
   - Drop `public/demo/sample-certificate.pdf`. The page count and a thumbnail appear.
   - Enter `lena.popescu@gmail.demo`, name Lena Popescu, a title, and type Certificate.
   - Click **Issue document**, check the email in the dialog, and click **Issue**. Watch it stamp, sign, encrypt and deliver.
   - Lena has no account yet: the outbox shows her invitation.
3. **Student shares (40 s).** Sign in as Hamza. The German B1 certificate and MSc from Hochschule Fulda, the hackathon
   certificate from UPT and the experience letter from Deutsche Bank are together, all Verified.
   - Tick the MSc and the experience letter, click **Generate URL**, and enter `XYZ GmbH` for 2 days.
   - The URL, its QR code and the expiry appear. Copy the URL.
4. **Company verifies (40 s).** Open the URL in a private window, or on a phone by scanning the QR code.
   - Both documents show **Verified** with four passed checks and the view-only pages.
   - The pages carry the watermark "Shared with XYZ GmbH · date · view only". There is no download and no print.
5. **Revocation (20 s).** Sign in as Hochschule Fulda and revoke the MSc from its row menu. Reload the company's URL: the MSc now
   says **Revoked**, and the experience letter stays Verified.
6. **Anyone checks a file (20 s).** Open **Check a document**.
   - Drop `public/demo/tampered-certificate.pdf` ("Winner (team)" was edited to "Winner (solo)"): **Not genuine**.
   - Drop `public/demo/original-certificate.pdf`: **Verified**. The file never leaves the browser; only its fingerprint is sent.

`npm run e2e` runs exactly this script as `tests/e2e/demo.spec.ts`.

## How a document is protected

- **Organisation keys:** each verified organisation gets an ES256 key pair when it is approved. Its private key is
  stored only encrypted with `MASTER_KEY`.
- **Issuing:** the PDF gets a verification tag on every page, with a QR code to `/check?id=…`. The tag is added in a
  band below the content, so it never covers anything. Then:
  - the SHA-256 of the stamped file is the fingerprint;
  - the organisation signs the fingerprint;
  - the file is encrypted with its own AES-256-GCM key;
  - the fingerprint is appended to a hash-chained, append-only ledger.
- **Sharing:** the URL holds a random token. Only its SHA-256 is stored. The URL stops working when it expires or the
  holder cancels it.
- **The four checks** shown to the company:
  1. The organisation is verified.
  2. The digital stamp is valid.
  3. The file is unchanged.
  4. The document is still valid on the ledger, and the whole chain is intact.

**What "view only" means.** The company sees page images rendered on the server, with the watermark drawn into the
pixels. There is no PDF link, no download and no print, and right-click and drag are blocked. This stops casual
saving and marks every view. **It cannot stop screenshots or photos of the screen.**

## Development

| Command | What it does |
|---|---|
| `npm run dev` / `npm run build` | Next.js 16 development server / production build |
| `npm test` | Unit tests (Vitest, in-memory fakes, no network) |
| `npm run e2e` | Playwright: seeds, then runs the demo script, every flow, and the design screenshots (`design-review/`) |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm run seed` | Clears and recreates all demo data (safe to re-run) |
| `npm run db:types` | Regenerates the database types after a migration |

The code follows clean architecture:

- `src/domain`: pure rules and ports.
- `src/application`: one use case per file. All authorisation happens here.
- `src/infrastructure`: Supabase, crypto, PDF.
- `src/composition`: wiring.
- `src/app`: pages and thin route handlers.

The design system (tokens and every component in each of its states) is at `/design`.
