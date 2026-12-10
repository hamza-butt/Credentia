# Build prompt: CREDENTIA MVP (the full spec, verbatim from the project owner)

You are building the MVP of **CREDENTIA**, a website where verified organisations (universities, companies, training providers) issue tamper-proof digital documents (degrees, certificates, experience letters) to people by their email address. The person logs in, sees and downloads their documents, selects one or more of them and gets a URL to share with a company. The company opens the URL, sees that the documents are genuine, and **can view them but cannot download them**.

This MVP is a **demo for Politehnica University of Timișoara (UPT)**. It must run reliably on a laptop during a live pitch, with **one fake trust authority, two fake issuing organisations (a university and a company), one fake user and one fake viewing company**. Keep the backend as simple as possible, but write it as production-quality code we will extend later: **clean architecture, component-based UI, tested core logic**. The jury cares a lot about design, so the interface must be **sleek and premium** (section 7a).

Before writing any code: read this whole prompt, then write a short implementation plan (phases, files, open questions) and wait for my OK. After each phase, stop, tell me exactly how to test it, and wait for my OK before the next phase.

Use context7 for current documentation of every library you use.

---

## 1. The workflow (our team's plan, follow it exactly)

There is **no Excel or CSV upload** and the system does **not read the PDF's content**. An organisation uploads one document together with the recipient's email. **The email is the unique ID** that connects a document to a person.

### Organisation registration and the trust authority

1. **Register and log in.** An organisation registers with its type (**university**, **company** or **training provider**), name, website domain, an official contact email and a password. It can log in straight away, but cannot issue anything yet. Show a small hint if the contact email's domain does not match the website domain.
2. **Verify the organisation.** The **trust authority** (in real life an accreditation body or the EU trusted issuers registry; in the MVP a fake demo role) reviews the registration and clicks Approve. On approval, the system **creates the organisation's own key pair**. The private key is the organisation's digital stamp. The organisation now shows a "Verified organisation" badge. The trust authority can also reject a registration with a reason.

### Organisation (university or company)

3. **Upload one document with the recipient's email.** A university uploads a degree or certificate; a company uploads an experience letter. The form has these fields: the PDF, the recipient's email, the recipient's name, the title, and the type (degree, certificate, experience letter, award or other).
4. **Confirm.** A confirmation step shows a preview of the details, with the email in large type ("Issue to anna.schmidt@gmail.demo?"), to catch typos. Then the organisation clicks Issue.
5. When Issue is clicked, the system does this:
   - **Stamp.** It adds a visible **verification tag** to the PDF: a small footer band reading "Verified by CREDENTIA · issued by Politehnica University of Timișoara · CRED-UPT-MSC-2026-0087", with a QR code that opens the public check for this document.
   - **Fingerprint.** It computes the SHA-256 of the stamped PDF.
   - **Digital stamp.** It signs the fingerprint with the **organisation's private key**.
   - **Ledger.** It writes a hash-chained ledger record with status valid.
   - **Encrypt and assign a key.** It encrypts the stamped PDF with **its own new file key** (AES-256-GCM). The file key is itself encrypted with the platform's master key and stored next to the file.
   - **Deliver.** The document becomes available to whoever logs in with that email. The system sends an email (in the MVP, it appears on a fake Outbox page). If the person has no account yet, the email invites them to sign up, and the document waits for them.
6. **Revoke.** The organisation can revoke a document later, for example one sent to the wrong email. All shared URLs then show Revoked. To fix a mistake, the organisation revokes the document and issues it again.

### User (the document holder)

7. **Log in** with the email the document was issued to. The MVP uses email + password for the demo accounts. Add "Continue with Google" through Supabase Auth if a Google OAuth client is configured, and hide the button otherwise. Documents from all organisations appear together, for example a degree from UPT and an experience letter from a company.
8. **My documents.** The user sees a list of all their documents. Each has a Verified badge and shows the issuing organisation. **Share is the main action:** a primary "Share" button opens the share dialog with that document already selected. **Download copy** is a small secondary action (an icon button with a tooltip): it returns the decrypted, stamped PDF. The UI explains that the shared URL is the official proof and a downloaded file is a copy that anyone can check with its QR code or on `/check`.
9. **Select documents.** The user ticks one or several documents with checkboxes and clicks **Generate URL**. They enter the company name and choose how long the URL works: 1, 2, 7 or 30 days.
10. **Share the URL.** The user gets the generated URL and a QR code and shares them with the company. They can see all their URLs and how often each was opened, and cancel any of them.

### Company (viewer)

11. **Open the URL.** The company opens it without an account. For each shared document it sees:
    - a result: Verified, Not genuine or Revoked
    - the four checks
    - the issuing organisation and the document details
    - the **document itself in a view-only viewer**
12. **View only.** The company **can view but cannot download**:
    - There is no download or print button and no direct link to the PDF file.
    - The document is rendered page by page as images on the server. It is shown with a diagonal watermark: "Shared with XYZ GmbH · 15 Dec 2026 · view only".
    - Right-click, drag and print are disabled on the viewer.
    - Be honest in the UI and README. Screenshots cannot be prevented. View-only stops casual downloading and marks every view.

### Anyone

13. **Check a file.** On a public page, anyone can drop a PDF. The browser computes its SHA-256 locally, and the page says whether that exact file was issued, by whom, and whether it is still valid. The file never leaves the device. The QR code in the verification tag also points to this page, with the document ID.

### The four verification checks (shown to the company)

| # | Check | Passes when |
|---|---|---|
| 1 | Organisation is verified | The issuing organisation exists and its status is `verified` |
| 2 | Digital stamp is valid | The signature verifies with the organisation's public key over the canonical payload |
| 3 | File is unchanged | SHA-256 of the decrypted PDF equals the stored fingerprint |
| 4 | Still valid on the ledger | The latest ledger record for that fingerprint has status `valid`, and the hash chain is intact |

---

## 2. Tech stack (do not add other frameworks)

- **Next.js** (App Router) + **TypeScript** (strict), one app: frontend and backend.
- **Tailwind CSS** + **shadcn/ui** for components.
- **Supabase**: Postgres (tables), Storage (private bucket for encrypted PDFs), Auth (email + password; Google optional).
- **Node `crypto`** for SHA-256 and AES-256-GCM. **`jose`** for ES256 key pairs, signing and verifying.
- **pdf-lib** to add the verification tag and to generate the demo PDFs. **qrcode** for QR codes. **pdfjs-dist** (server side) to render PDF pages to PNG images for the view-only viewer.
- **zod** for validating every API input.
- **Vitest** for unit tests, **Playwright** for one end-to-end demo test.
- Server Components by default; `"use client"` only for small interactive components (forms, dialogs, the selection list, the file drop zone, the viewer).

---

## 3. Architecture: clean architecture

Follow the dependency rule: **inner layers never import outer layers.**

```
src/
  domain/                  # pure TypeScript, no framework, no I/O
    entities/              # Organisation, Credential, Share, LedgerRecord
    value-objects/         # Fingerprint, OrganisationStatus, CredentialStatus, ShareToken, ExpiryDays
    errors/                # DomainError subclasses (OrganisationNotVerified, ShareExpired, ...)
    ports/                 # interfaces: OrganisationRepository, CredentialRepository, ShareRepository,
                           # LedgerRepository, FileStorage, Encryptor, KeyWrapper, Hasher,
                           # KeyPairGenerator, Signer, SignatureVerifier, PdfStamper,
                           # PdfPageRenderer, EmailSender, Clock, TokenGenerator
  application/             # use cases, one per file, depend only on domain
    register-organisation.ts
    approve-organisation.ts      # trust authority
    reject-organisation.ts       # trust authority
    issue-credential.ts          # one document + recipient email
    revoke-credential.ts
    list-my-documents.ts
    download-my-document.ts
    create-share.ts
    list-my-shares.ts
    cancel-share.ts
    view-share.ts              # checks + metadata for the company
    render-shared-page.ts      # one watermarked page image, only for a valid share
    check-file-fingerprint.ts
  infrastructure/          # implements the ports
    supabase/              # client factories (server only), repositories
    crypto/                # NodeHasher, AesGcmEncryptor, MasterKeyWrapper, JoseKeyPairGenerator,
                           # JoseSigner, JoseVerifier, RandomTokenGenerator
    pdf/                   # PdfLibStamper (verification tag + QR), PdfJsPageRenderer (PNG + watermark)
    storage/               # SupabaseFileStorage
    email/                 # OutboxEmailSender (writes to demo_outbox)
    ledger/                # SupabaseLedgerRepository (hash chain)
  composition/             # container.ts: wires use cases with real adapters (server only)
  app/                     # Next.js routes, pages and API route handlers (presentation)
  components/
    ui/                    # shadcn components, untouched
    features/              # credential-card, status-badge, document-select-list, share-dialog,
                           # share-result, verify-result-banner, check-list, view-only-viewer,
                           # file-drop-zone, issue-form, confirm-issue-dialog, credentials-table, org-status-badge,
                           # approval-table, outbox-list, demo-role-card
    layout/                # header, page-shell
  lib/                     # tiny shared helpers (formatting dates, cn())
tests/
  unit/                    # domain + application tests with in-memory fakes of the ports
  e2e/                     # Playwright demo test
scripts/
  generate-keys.ts         # creates MASTER_KEY
  seed.ts                  # trust authority, organisations, user, documents, PDFs, share, revoked, tampered file
supabase/
  migrations/              # SQL for tables, indexes, RLS, ledger trigger
```

Rules:
- **API route handlers are thin:** parse and validate with zod → call one use case from `composition/container.ts` → map the result or the domain error to an HTTP response.
- **Use cases contain the business rules** and talk only to ports. Every use case gets unit tests with in-memory fakes (no database in unit tests).
- **Only infrastructure** imports Supabase, `crypto`, `jose`, pdf-lib, pdfjs or the file system.
- **Components are small and single-purpose.** Pages compose feature components; feature components compose `ui` components. No business logic in components.
- **Secrets never reach the browser.** `SUPABASE_SERVICE_ROLE_KEY` and `MASTER_KEY` are read only in `infrastructure/` and `composition/`; add `import "server-only"` to those files. Organisation private keys are stored only encrypted (section 5) and decrypted only in memory to sign.
- Name things after the domain: organisation, credential, share, fingerprint, ledger record, verification tag.

---

## 4. Database (Supabase migrations)

Create these 7 tables. Enable RLS on all of them with **no public policies**; the app accesses them only from the server with the service role key, and every use case does its own authorisation check.

**`organisations`**
- `id` uuid primary key
- `type` text check in (`university`, `company`, `training_provider`)
- `name` text, `domain` text, `contact_email` text unique
- `owner_user_id` uuid (the Supabase user who registered it)
- `status` text check in (`pending`, `verified`, `rejected`), `rejection_reason` text null
- `did` text unique, set on approval (`did:web:upt.ro`)
- `public_jwk` jsonb, set on approval
- `private_jwk_encrypted` text, set on approval (the private key encrypted with `MASTER_KEY`)
- `verified_at` timestamptz, `created_at` timestamptz

**`trust_admins`**
- `user_id` uuid primary key (users who act as the trust authority and approve organisations)

**`credentials`**
- `id` text primary key, readable format: `CRED-UPT-MSC-2026-0087`
- `organisation_id` uuid → organisations
- `holder_email` text (lower-cased, trimmed): **the unique ID that links the document to a person**; index it
- `holder_name` text
- `title` text, `type` text check in (`degree`, `certificate`, `experience_letter`, `award`, `other`)
- `issued_at` timestamptz
- `status` text check in (`valid`, `revoked`)
- `fingerprint` char(64) unique (SHA-256 hex of the stamped PDF)
- `signature` text (compact JWS)
- `pdf_path` text (object path in the private bucket `credentials`)
- `pdf_iv` text, `pdf_auth_tag` text (base64)
- `wrapped_file_key` text (the file's AES key, encrypted with `MASTER_KEY`)
- `page_count` int
- `created_at` timestamptz

**`shares`**
- `id` text primary key, readable format: `SHR-XYZ-7F3A`
- `owner_user_id` uuid
- `recipient` text (XYZ GmbH)
- `token_hash` char(64) unique (SHA-256 of the secret token; never store the token)
- `expires_at` timestamptz
- `revoked` boolean default false
- `open_count` int default 0, `last_opened_at` timestamptz null
- `created_at` timestamptz

**`share_items`**
- `share_id` text → shares, `credential_id` text → credentials; primary key on both

**`ledger`**
- `seq` bigserial primary key (display as `L-<seq>`)
- `fingerprint` char(64), `organisation_did` text
- `status` text check in (`valid`, `revoked`)
- `created_at` timestamptz
- `prev_hash` char(64) (64 zeros for the first record)
- `hash` char(64) = SHA-256 of `prev_hash|fingerprint|organisation_did|status|created_at ISO`
- A trigger that **rejects UPDATE and DELETE**. Revoking appends a new record.

**`demo_outbox`** (fake email for the demo)
- `id` uuid, `to_email` text, `subject` text, `body` text, `link` text, `created_at` timestamptz

A user owns a credential when the signed-in user's email equals `holder_email` (lower-cased). No separate linking table is needed in the MVP. A credential issued to an email that has no account yet simply waits; it appears as soon as someone signs up and confirms that email.

---

## 5. Crypto details (implement exactly)

- **Organisation key pair:** created on approval with ES256 (P-256). The public key goes in `public_jwk`. The private key is encrypted with AES-256-GCM using `MASTER_KEY` and stored in `private_jwk_encrypted`.
- **Verification tag:** stamped onto the PDF with pdf-lib before fingerprinting: a footer band on every page with the text above and a QR code linking to `/check?id=<credential id>`.
- **Fingerprint:** SHA-256 of the stamped PDF bytes, lowercase hex.
- **Canonical payload to sign:** JSON with keys in this order, no spaces: `{"credentialId","fingerprint","organisationDid","issuedAt"}`. Compact JWS, ES256, header `kid` = `<organisation did>#key-1`.
- **File encryption:** a new random 32-byte file key per credential; AES-256-GCM with a fresh 12-byte IV and the credential ID as additional authenticated data. Store only ciphertext in the bucket. Wrap the file key with `MASTER_KEY` (AES-256-GCM) into `wrapped_file_key`.
- **Share token:** 32 random bytes, base64url. The URL is `/s/<token>`. Store only `sha256(token)`; compare in constant time.
- **View-only pages:** `/api/share/<token>/page/<credentialId>/<n>` returns one PNG page rendered at 1.5× scale with the watermark drawn in, sent with `Cache-Control: no-store` and `Content-Disposition: inline`. It only works while the share is valid, and the credential must be in that share.
- **Ledger hash chain:** a `verifyChain()` function that recomputes all hashes in order; check 4 fails if the chain is broken.
- `scripts/generate-keys.ts` prints `MASTER_KEY` (base64, 32 bytes) for `.env.local`.

---

## 6. API routes

| Method + path | Who | Use case |
|---|---|---|
| `POST /api/organisations/register` | Signed-in user | Register an organisation (status pending). |
| `GET /api/trust/organisations` | Trust authority | List organisations by status. |
| `POST /api/trust/organisations/[id]/approve` | Trust authority | Verify; create and store the key pair; set `did`. |
| `POST /api/trust/organisations/[id]/reject` | Trust authority | Reject with a reason. |
| `POST /api/org/issue` | Verified organisation owner | Multipart: one PDF (max 10 MB, must be a PDF) + `{recipientEmail, recipientName, title, type}`. Validate, issue, return the credential. |
| `GET /api/org/credentials` | Organisation owner | List its credentials with status. |
| `POST /api/org/credentials/[id]/revoke` | Organisation owner | Revoke, append ledger record. |
| `GET /api/me/documents` | Signed-in user | Credentials where `holder_email` = user email. |
| `GET /api/me/documents/[id]/download` | Owner | Decrypt and return the stamped PDF as a download. |
| `POST /api/me/shares` | Owner | Body `{credentialIds: string[], recipient, expiresInDays: 1\|2\|7\|30}`. All credentials must belong to the user. Return `{shareId, url}`; the token appears only in this response. |
| `GET /api/me/shares` | Owner | List shares with documents, status and open count. |
| `POST /api/me/shares/[id]/cancel` | Owner | Cancel a share. |
| `GET /api/share/[token]` | Public | Run the four checks per document; return results, details and page counts. Never return the PDF. |
| `GET /api/share/[token]/page/[credentialId]/[n]` | Public | One watermarked PNG page (section 5). |
| `GET /api/check-file/[sha256]` | Public | Fingerprint on the ledger? Organisation, title, date, status; never the holder's email. |
| `GET /api/check-id/[credentialId]` | Public | Same, by certificate ID (used by the QR in the verification tag). |

Return errors as `{ error: { code, message } }` with proper HTTP status codes. Map domain errors in one place.

---

## 7. Pages

| Route | Audience | Content |
|---|---|---|
| `/` | Everyone | Hero + five demo role cards: Trust authority, University (UPT), Company issuer (Nova Software), User (Anna), Viewing company (XYZ GmbH). Each logs in as that demo account or opens the company view. |
| `/login`, `/register` | Everyone | Email + password, optional Google button, one-click demo buttons on login. |
| `/org/register` | Signed-in user | Register an organisation; afterwards a "Waiting for verification" screen. |
| `/trust` | Trust authority | Pending organisations with type, Approve / Reject; verified list. |
| `/org` | Organisation | Status badge; upload form (PDF, recipient email, name, title, type) with a confirmation step; credentials table with Revoke. |
| `/me` | User | My documents with checkboxes, Verified badges, a primary Share button and a secondary "Download copy" icon; a sticky action bar "2 selected · Generate URL". |
| Share dialog | User | Company name + duration → the URL, copy button, QR code, expiry date. |
| `/me/shares` | User | Shares: recipient, documents, expiry countdown, times opened, status, Cancel. |
| `/s/[token]` | Company | Result per document, checks, details, view-only viewer. Clear states for expired, cancelled or unknown URLs. |
| `/check` | Anyone | Drop a PDF, or arrive from a QR with `?id=`; result card. |
| `/demo/outbox` | Demo | The fake emails with their links. |

The visual design is specified in section 7a. It matters as much as the functionality.

---

## 7a. Design: sleek, premium, trustworthy (top priority)

The university jury cares a lot about design. The product must look like a polished, funded product, not a hackathon prototype or a default template. Use the frontend-design skill if it is available, and treat every screen as something that will be shown on a big screen in a pitch.

### Design direction

- **Feeling:** calm, precise, official and modern. Think of a premium banking app or a well-designed government digital service, not a crypto dashboard. Trust comes from restraint: generous white space, a strict grid, few colours, beautiful type.
- **One idea per screen.** Each page has one obvious main action and one clear hierarchy.
- **No template look:** no default shadcn grey everywhere, no stock gradients, no emoji, no clip-art. Every page should look deliberately composed.

### Design tokens (define these first, in `src/styles/tokens.css` and the Tailwind theme, then use only tokens)

- **Colour**
  - Ink `#0F1B2D` (text), Slate `#56606E` (secondary text), Line `#E3E7EE` (borders), Canvas `#F6F7FA` (page), Surface `#FFFFFF` (cards).
  - Brand teal `#087F5B`, brand-hover `#066B4C`, brand-tint `#E6F7F1`.
  - Status: Verified green `#1E7B3A` on `#E8F7EC`; Not genuine red `#B42318` on `#FDECEA`; Revoked amber `#B54708` on `#FEF3E2`; Expired grey `#4A5563` on `#EEF0F3`.
  - Every text and background pair must meet WCAG AA contrast (4.5:1).
- **Typography:** Inter for UI text, Space Grotesk for headings and big numbers, a refined serif (Fraunces) only for the certificate preview's title and holder name. Type scale: 12 / 14 / 16 / 20 / 24 / 32 / 48. Body 16 px, line height 1.6. Tabular numbers for IDs and dates. Credential IDs and fingerprints in a monospace font, shortened with an ellipsis and a copy button.
- **Spacing:** 4 px base; use 8 / 12 / 16 / 24 / 32 / 48 / 64. Content max width 1120 px; 12-column grid on desktop.
- **Radius:** 10 px controls, 16 px cards, 24 px hero panels. **Borders** 1 px Line. **Shadows:** at most one soft shadow level for raised cards; prefer borders.
- **Icons:** lucide-react, 1.5 px stroke, 16 or 20 px, always next to a text label except for well-known icons (copy, close).
- **Motion:** subtle and fast (150–250 ms, ease-out): cards rise 2 px on hover, dialogs fade and scale from 98%, the verify checks tick in one after another (80 ms stagger), the result banner fades in. Respect `prefers-reduced-motion`.

### Signature elements (make these memorable)

1. **Certificate preview card:** a credential is shown as a small elegant document: off-white paper colour `#FFFDF8`, thin border, organisation name in small caps at the top, the title in Fraunces, holder name, date and credential ID at the bottom, and a subtle seal mark (an SVG rosette in brand teal) in a corner. Use it in My documents (with the selection checkbox, Share button and Download copy icon), the share dialog and the company view.
2. **Verification result:** a large, confident banner at the top of each document on `/s/[token]`: icon, one-word result (Verified / Not genuine / Revoked / URL expired), one sentence ("Issued by Politehnica University of Timișoara on 3 July 2026 and unchanged since"), then the four checks as a clean vertical list with animated ticks. On a phone, the banner fills the first screen.
3. **Trust strip:** a thin line under the verify result: "Checked in your browser · Signature ES256 · Ledger L-71820 · Fingerprint 9e07…" in small monospace, with a "How this works" link opening a short explainer dialog.
4. **Status badges:** pill-shaped, tinted background with a matching icon and text, identical everywhere. Organisation badges (Pending / Verified organisation / Rejected) use the same component.
5. **View-only viewer:** pages on a soft grey backdrop, each page as a crisp image with a thin shadow, a faint diagonal watermark, page numbers, and a small "View only" pill in the corner. It must feel like a premium document viewer, not a locked-down box.

### Screen by screen

- **Home `/`:** a strong hero with the headline "Every official document, provable in one scan", a one-line subhead, and a right-side visual: a stacked set of three certificate preview cards with a Verified badge. Below it, the five demo role cards (Trust authority, University, Company issuer, User, Viewing company) with an icon, a one-line description and a clear button. Then a simple 4-step "How it works" row matching our workflow: Organisation issues → Stamp and encrypt → User shares a URL → Company views and verifies. No long text.
- **Login and register:** a centred, minimal card with the logo; the demo accounts as large buttons; the email and password form below; "Continue with Google" only when configured.
- **Organisation registration `/org/register`:** a short two-step form (organisation details, then contact) and a calm "Waiting for verification" screen with a pending badge and what happens next.
- **Trust authority `/trust`:** a focused review queue: each pending organisation as a card with its type (University / Company / Training provider), name, domain, contact email (with a domain-match hint), registration date, and Approve / Reject buttons. Approve shows a success toast "UPT is verified and has its own digital stamp".
- **Organisation dashboard `/org`:** header with the organisation name and a "Verified organisation" badge. Summary tiles (Issued, Valid, Revoked). The **upload form** is the hero of this page: a large PDF drop zone (showing the file name, page count and a small first-page thumbnail once dropped) next to the fields Recipient email · Recipient name · Title · Type, and one primary "Issue document" button. Clicking it opens the **confirmation dialog**: a certificate preview card plus the recipient email in large type, with "Issue" and "Edit" buttons. While issuing, show the progress (stamping → signing → encrypting → delivered) with a small animated step indicator, then a success state with "Issue another". Below it, the credentials table: sticky header, search, status filter, row menu with Revoke behind a confirmation dialog that explains the consequence.
- **User documents `/me`:** a greeting ("Welcome back, Anna"), then a responsive grid of certificate preview cards (3 columns desktop, 1 on phone), each with a checkbox in the corner, a Verified badge, a primary **Share** button and a quiet secondary **Download copy** icon button (tooltip: "Download copy · verifiable by its QR code"). Selecting cards highlights them with a teal outline and reveals a sticky bottom action bar: "2 documents selected · Generate URL". Friendly empty state.
- **Share dialog:** step 1 shows the selected documents as small chips, the company name field and a duration segmented control (1 day, 2 days, 7 days, 30 days); step 2 shows the generated URL in a copy field, a large crisp QR code, "Expires on 17 Dec 2026, 09:00", and "View only: the company cannot download these documents."
- **Shares `/me/shares`:** a clean list: recipient, document titles, expiry countdown ("Expires in 1 day 6 h"), times opened, status, Cancel.
- **Company view `/s/[token]`:** mobile first. A header "Shared with XYZ GmbH by Anna Schmidt · view only". For each document: the result banner, the four checks, the details, then the **view-only viewer**: pages shown one under another as images on a soft grey backdrop with the diagonal watermark, page numbers, and a small "View only" pill; no download, print or open-in-new-tab controls. If several documents are shared, a tab or segmented switch at the top moves between them. The error states (expired, cancelled, unknown) are designed as carefully as the success state.
- **Check a file `/check`:** one large drop zone in the middle of the page with a dashed border that turns brand-tinted on drag-over; then a result card that animates in. A one-line privacy note: "Your file never leaves your device." When opened from the QR (`?id=`), show the result for that certificate directly.
- **Outbox `/demo/outbox`:** looks like a minimal email client: list on the left, the selected email on the right, with a rendered "View my documents" button.

### States and details

- Every data view has designed **loading** (skeletons matching the layout), **empty** and **error** states.
- Toasts for copy, URL generated, share cancelled, revoke done, organisation approved, certificates issued.
- Dates in a human format ("3 July 2026"), relative times where useful ("2 hours ago").
- Responsive at 375, 768, 1280 and 1440 px widths. No horizontal scrolling, touch targets of at least 44 px.
- Light mode only for the MVP, but use the tokens so dark mode can be added later.

### Design quality gate (do this at the end of every UI phase)

1. Run the app and take Playwright screenshots of every page touched in this phase at 1440 px and 375 px wide, saved to `design-review/`.
2. Look at each screenshot critically as a senior product designer: alignment to the grid, consistent spacing, type hierarchy, colour use, contrast, empty and loading states, visual balance, anything that looks default or unfinished.
3. Fix what you find, take the screenshots again, and list the improvements in your phase summary.

Also build a `/design` page (hidden from navigation) that shows the tokens and every feature component in all its states, so I can review the design system in one place.

---

## 8. Demo data (`npm run seed`)

Create in Supabase:

- **Trust authority:** `trust@credentia.demo` / `Demo-Trust-2026!`.
- **University, verified:** Politehnica University of Timișoara, type university, domain `upt.ro`, `did:web:upt.ro`, owner `registrar@upt.demo` / `Demo-UPT-2026!`, with its key pair created.
- **Company issuer, verified:** Nova Software SRL, type company, domain `novasoftware.ro`, `did:web:novasoftware.ro`, owner `hr@nova.demo` / `Demo-Nova-2026!`, with its key pair created.
- **Organisation, pending:** "Timișoara Coding Academy", type training provider, owner `office@academy.demo` / `Demo-Academy-2026!`, so the trust authority can approve it live in the demo.
- **User:** Anna Schmidt, `anna.schmidt@gmail.demo` / `Demo-Anna-2026!`.
- **Viewing company:** XYZ GmbH. No account; the home page's company card opens the demo share URL.
- **Anna's documents**, all issued to `anna.schmidt@gmail.demo` through the real issue use case (so they get the verification tag, fingerprint, signature, ledger record and encryption). Generate the source PDFs with pdf-lib: a clean certificate layout with the organisation name, title, holder name, date and credential ID (a letter layout for the experience letter).
  - `CRED-UPT-BSC-2024-0412`: BSc Computer Science, 5 July 2024
  - `CRED-UPT-MSC-2026-0087`: MSc Software Engineering, 3 July 2026
  - `CRED-UPT-HACK-2026-1043`: Winner (team), E³UDRES² Hackathon 2026, 11 December 2026
  - `CRED-NOVA-EXP-2026-0007` from Nova Software SRL: Experience letter, Junior Software Engineer, March 2025 to September 2026
- **A second holder:** Max Weber, `max.weber@gmail.demo`, `CRED-UPT-HACK-2026-1044`: Participant, E³UDRES² Hackathon 2026, then **revoked**.
- **A demo share:** Anna's MSc (from UPT) and experience letter (from Nova Software) for XYZ GmbH, 2 days. Print its URL at the end of the seed and save it so the company card can open it.
- **A tampered file:** a copy of Anna's stamped hackathon PDF with "Winner (team)" changed to "Winner (solo)", saved to `public/demo/tampered-certificate.pdf`; the genuine stamped file saved to `public/demo/original-certificate.pdf`.
- **Sample upload file:** `public/demo/sample-certificate.pdf` (a certificate for Lena Popescu) so I can demo a live upload to `lena.popescu@gmail.demo`, an email with no account yet.

The seed must be safe to run again (clear and recreate demo data).

---

## 9. Tests

**Unit (Vitest, in-memory fakes, no network):**
- Hasher: known SHA-256 vector.
- Encryptor and key wrapper: round trips; a changed ciphertext, a wrong file key or a wrong credential ID fails.
- Key pair, signer and verifier: a valid signature verifies; a changed fingerprint or another organisation's key fails.
- PDF stamper: the stamped PDF contains the verification tag text; stamping changes the fingerprint.
- Ledger: chain verifies; editing one record breaks it.
- Use cases: register and approve (keys created only on approval; a pending organisation cannot issue), issue (valid input; invalid email; not a PDF; unverified organisation cannot issue; email is lower-cased and trimmed; recipient without an account gets an invite and sees the document after signing up), revoke, list and download (only own documents), create share (several documents, only own documents, token returned once, only the hash stored), view share (verified, expired, cancelled, revoked, tampered file, rejected organisation), render page (refused for an expired share or a credential not in the share), check file and check ID.

**End-to-end (Playwright), the demo script:**
1. Log in as the trust authority, approve "Timișoara Coding Academy".
2. Log in as UPT, upload `sample-certificate.pdf` for `lena.popescu@gmail.demo`, confirm, see it issued; the outbox shows Lena's invite email.
3. Log in as Anna, see her verified documents from UPT and Nova Software, download a copy of one and check that copy on `/check` (Valid), select the MSc and the experience letter, generate a URL for "XYZ GmbH" for 2 days.
4. Open the URL logged out: both documents Verified (one from UPT, one from Nova Software), 4 checks passed each, pages visible, no download link present in the page.
5. Log in as UPT, revoke the MSc; reopen the URL: the MSc shows Revoked, the experience letter stays Verified.
6. On `/check`, drop the tampered PDF: Not genuine. Drop the original: Valid.

`npm test` and `npm run e2e` must both pass before you say a phase is done.

---

## 10. Phases (stop after each one)

1. **Setup:** Next.js, Tailwind, shadcn, Vitest, Playwright, folder structure, `CLAUDE.md` with these architecture and design rules, `.env.example`, `generate-keys` script.
2. **Design system:** tokens, fonts, the themed shadcn components, the signature elements (certificate preview card, status badges, result banner, trust strip, view-only viewer shell), and the `/design` page. Run the design quality gate.
3. **Domain + crypto + PDF:** entities, value objects, ports, crypto adapters, PDF stamper and page renderer, ledger chain, all with unit tests.
4. **Database + seed:** migrations, RLS, ledger trigger, repositories, seed script.
5. **Organisation flow:** register, trust authority approval with key creation, upload form with confirmation, issue and revoke use cases, outbox. Design quality gate.
6. **User flow:** login, My documents with Share and Download copy, multi-select, Generate URL dialog with QR, shares page, cancel. Design quality gate.
7. **Company flow:** view share, view-only viewer with watermarked pages, `/check` page and QR entry. Design quality gate, with extra care on the phone layout.
8. **Polish + demo:** home page, a final design pass across all pages, Playwright demo test, README with setup and demo steps.

At the end of each phase tell me: what was built, how to run it, what to click to test it, and what is not done yet.

## 11. Definition of done for the MVP

- `npm run dev`, `npm run seed`, `npm test`, `npm run e2e` and `npm run build` all succeed.
- The whole workflow in section 1 works in the browser, including on a phone-sized screen for `/s/[token]`.
- The company view never exposes a PDF URL or download control, and page images are refused once a share expires or is cancelled.
- Every page passes the design quality gate in section 7a at 1440 px and 375 px, with final screenshots in `design-review/`.
- No secret appears in client bundles, logs or API responses.
- README explains: create a Supabase project, run migrations, fill `.env.local`, generate the master key, seed, run, and the 3-minute demo script.

Out of scope for the MVP (do not build): Excel or CSV bulk upload, reading data from the PDF, linking several emails to one account, a key vault or hardware security module, encrypting names and titles in the database, background jobs, staff roles inside an organisation, university single sign-on, real email sending, the EBSI ledger, editing a certificate after issuing (revoke and reissue instead).
