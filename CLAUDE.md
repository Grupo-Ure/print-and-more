# Auftragssystem — Order Intake & Production Control

Internal desktop tool for a print and advertising shop (product name in the
app: **Print And More**). Used by a small team to manage customer orders
across multiple production departments: order intake, status tracking
through the production workflow, inventory, customer approvals, time
logging, and history logging.

This file describes **architecture, domain model, and workflows** — the stable
properties of the application. Open work and known gaps are tracked in Jira,
not here. The authoritative source for library versions is `package.json`; the
authoritative source for UI dimensions is the relevant CSS file.

**[DOCS.md](DOCS.md) is the entry point into the [docs/](docs/) folder.** It is
the main file to consult whenever you need to know the architectural patterns
we follow or should follow — coding standards, per-role skill docs, and
reference material. Read it (and the docs it links) before making changes.

> This file is the project's `CLAUDE.md` and doubles as its README — the
> conventions below apply to AI assistants working in this repo as well as
> to human contributors.

## Working with this project

**Schema changes go through migrations.** The hosted Supabase project is
changed only by the release's `deploy` job, from the files in the repo:

- **Every schema change is a new migration** under `supabase/migrations/`
  (`supabase migration new <name>`): tables, columns, enum values, check
  constraints, RLS policies, triggers, functions, and changes to catalog
  master data alike. Nothing is changed by hand in the Supabase dashboard or
  SQL editor, and nothing is changed by editing an existing migration file.
- **Applied migrations are frozen.** The dated base files (types, core,
  orders, products, …) are the schema as it stands; a correction is a new
  migration on top, never an edit of the file that is already applied. The
  current baseline is the `20260930…` set the job elimination rewrote
  ([.plans/JOB_ELIMINATION.md](.plans/JOB_ELIMINATION.md)) — a one-off
  suspension of this rule, agreed with the client against a database reset;
  the rule holds again from that baseline.
- `supabase/seed.sql` only feeds fresh databases (local, CI). A change to
  master data that production must also see needs a migration as well.
- A migration is verified against a local Supabase (`supabase db reset`
  replays every migration plus the seed) and the e2e suite before it is
  merged; the release's `deploy` CI job applies it to production, nobody
  pushes it by hand. After it lands, regenerate `src/types/supabase.ts` — the product
  schemas' drift assertions will not compile until the types match.
- No destructive change (drop, rename, type change of a populated column)
  without a data-preserving path in the same migration.

The Supabase CLI workflow and the migration rules are spelled out in
[docs/coding-standards.md](docs/coding-standards.md) ("Migrations").

Releases follow [docs/releasing.md](docs/releasing.md); the GitHub release
body is generated from the user-facing sections of the PRs it ships.

**Language — the repo is being Anglicized; English is the target.**

The goal is to remove German from the codebase. German is legacy, not a
convention to preserve. Do **not** introduce or re-introduce German
identifiers, names, or strings. The one place German belongs is what a person
reads: the app's German texts in the catalog and the wording of the mails (see
"Texts" below).

- All prose (docs, comments, commit messages, PRs) is **English**.
- **Code is English** — table/column names, enum types, function/RPC names,
  TypeScript identifiers, file names. When you touch code with leftover German,
  translate it; don't preserve it "to match the source."
- **Rename map** (use it; don't invent parallel names):
  [.plans/DB_RENAME_MAP.md](.plans/DB_RENAME_MAP.md) (schema identifiers, enum
  types, enum/check values, functions). It is a *finished plan*: it settles what
  a German name became, and is frozen at that point — where a later stream
  renamed something again, its own plan is the newer word (the job elimination
  is the one that has, see [.plans/JOB_ELIMINATION.md](.plans/JOB_ELIMINATION.md)).
- **Known remaining German** (deferred, tracked — not "the convention"):
  **stored enum VALUE strings** inside product specs (e.g. binding colour
  `'SCHWARZ'`, fold `'MITTELFALZ'`, the material list in
  `src/config/materialien.ts`). Columns are plain `text`; the app shows each
  value by its glossary word. Deferred to a shop-confirmed value-rename pass.
- The product name **"Auftragssystem"** is a proper noun (repo/product name) and
  is left as-is.

**Texts — the app is German or English, per user.**

Every text a person reads comes from the catalog, never from a literal in a
component. The catalog is `src/i18n/locales/{en,de}/`, one file per area
(`orders`, `settings`, `glossary`, …); a text's key is its path
(`orders.header.startProcessing`). A user's language is `users.language`
(German by default), chosen on the profile page.

- **Adding a text:** add the key with its English to the area's file under
  `en/`, and its German to the same file under `de/` — the German files are
  typed against the English ones, so a key without German does not compile.
  Then add where it appears to `src/i18n/descriptions/en.ts` and `de.ts`
  (what Settings → *Translations* shows beside it), and a row to the Notion
  *Translations* table. Every new text ships with its German in the same
  change.
- **Using it:** a component takes `const { t, language } = useWording()`
  ([useWording.ts](src/i18n/useWording.ts)); a pure function that words
  something (history sentences, the PDFs, label helpers) is handed `t`.
  A text with values names them in single curly brackets (`{customer}`); one
  with a count has `_one` / `_other` keys; one that needs a piece of the page
  inside it (a link, a coloured status) goes through
  [`fillSlots`](src/i18n/slots.ts).
- **A stored value is named by the glossary:** a status, department, product
  type or option shows through `glossaryLabel(t, group, value)`
  ([glossary.ts](src/i18n/glossary.ts)), keyed by the value
  (`glossary.productStatus.PREPRESS`). A new enum value without its word does
  not compile.
- **A validation message is a key:** a Zod schema is built before a language
  is known, so its message is the key of its text and the form's error line
  translates it.
- **A changed meaning is a new key.** The shop's admins reword the German in
  Settings (see *Translation overrides*); an override belongs to its key. A
  corrected typo keeps the key; a text that now says something else gets a
  new one, so an old override does not apply to it.
- **What stays out of the catalog:** the mails (German, in `email_settings`
  and the function templates), the customer app (its own
  `lib/messages.ts`), and names that read the same in both languages (a
  paper size, a brand).
- `npm run lint` refuses a literal in a component's markup — as text, or in
  an attribute a person reads (`title`, `placeholder`, `aria-label`, …)
  (`i18next/no-literal-string`; the vendored `src/components/ui/*` are not
  checked). It does not see a literal handed to a function, such as a toast:
  that one is on the author.

**Issue tracking** — work is tracked in **Jira**, project **Print And More**
(issue key prefix `MKS`). When asked about tasks/tickets, look there first.

**Project documentation lives in Notion; process maps in Obsidian.**

The documentation that describes the *business* — how the shop works, what a
feature is meant to do, what was agreed with the client — is written in
**Notion, workspace `pam`, page *App documentation***: the requirements pages,
the mirrors of the technical plans, the E2E test plan (the *Tests* database,
which is also the review tracker), the client briefs and the meeting notes. It
is deliberately **not** kept in this repository, and it is **a source of truth
to consult when assessing or planning work**, alongside the code and Jira.

The **process maps** are the one exception: they stay in the **Obsidian
vault, folder `Print And More`** (on this machine
`/mnt/c/Users/brian/Documents/Obsidian Vault/Print And More/`), as a `.bpmn`
plus the note that embeds it — see the `process-map` skill.

- **Written in Notion:** the requirement for a workflow or feature, the
  client-facing documents (what we sent the client, what came back), the test
  plan, system, settings and catalog documentation, and a mirror of each
  technical plan. The test: if the audience is the client or the business
  rather than someone editing this codebase, it is a Notion page.
- **Stays in the repo:** documentation that only makes sense next to the code
  — [DOCS.md](DOCS.md) and [docs/](docs/) (coding standards, skill docs, tool
  reference), the e2e suite's own README and its test registry, the rename
  maps, and the technical plans and stream records in [.plans/](.plans/).
- **Conventions:** one page per subject, under the section of *App
  documentation* it belongs to. A map describes the **target state** and is
  kept current; a plan page carries the same `Created:` / `Finished:` header
  as a repo plan and is a record once finished.
- **Requirements first, code second.** A feature is thought through, written
  up and agreed in Notion before it is built, so Notion is where expectations
  are settled and the place to read before proposing work. When the code and
  the requirement disagree, that is a discrepancy to raise — don't silently
  change the code to match the page, or the page to match the code.

**Where things go**
- **CLAUDE.md** (this file) — stable architecture, domain model, workflows. No
  version pins, no pixel widths, no status or to-do lists (those live in Jira).
- **[DOCS.md](DOCS.md)** — documentation index; entry point to
  [docs/](docs/) (coding standards, skill docs, reference). Consult it for the
  architectural patterns to follow.
- **Notion `pam` → *App documentation*** — the business and client-facing
  documentation: requirements, client reviews, the test plan, system and
  settings documentation, plan mirrors. **Obsidian vault `Print And More/`** —
  the process maps only. Both outside the repo; see "Project documentation
  lives in Notion; process maps in Obsidian" above. New documents of that kind
  are created there, not under `.plans/`.
- **[.plans/](.plans/)** — one file per work stream: the decisions it locked,
  the packages it shipped, and what each one found. It is the project's
  **history**, not a reference that tracks the current code — see "Plans are
  a record" below before touching anything in it. Examples:
  [electron_porting.md](.plans/electron_porting.md) /
  [electron_workplan.md](.plans/electron_workplan.md) (the Electron port),
  [JOB_ELIMINATION.md](.plans/JOB_ELIMINATION.md) (the product replacing the
  job as the unit of work), [DB_RENAME_MAP.md](.plans/DB_RENAME_MAP.md) (the
  German→English schema rename). A new stream's technical plan is written
  here and mirrored in Notion; its requirement and any client document belong
  in Notion only.
- **`package.json`** = library versions; CSS files = UI dimensions. Don't
  duplicate those into prose.

**Plans are a record, not a living document.**

Every file in `.plans/` carries, directly under its title, the date it was
started and the date it was finished:

```
Created: 2026-09-29
Finished: 2026-10-01
```

`Finished: —` while the stream is still running; fill the date in with the
last package. A plan that is still open is written in as it goes — that is
what the per-package "done" entries are for.

**Once a plan is finished it is never edited again.** Not to correct it, not
to fold in a later rename, not to note that something it describes has since
changed. The point of keeping these files is to be able to read back what was
decided and done *at that time*; editing one erases the trace. A later change
writes its own plan, and may link to the older one — a finished plan being
out of date relative to today's code is expected, not a defect to repair.
This is why `DB_RENAME_MAP.md` still describes the schema as it stood after
the German→English rename and says nothing about the job elimination that
came later.

The same holds for a **plan page in Notion**: it carries the same header and
is equally a record once finished. The **process maps and their notes are the
exception** — they describe the target state of the business process, so they
are edited as that process changes.

## Tech Stack

- **Frontend:** React + TypeScript + Vite; TanStack Query for server state
  (`src/queries/*`), TanStack Form + Zod for product forms.
- **Styling:** Tailwind CSS + CSS variables (colour system in `index.css`);
  shadcn-style primitives vendored under `src/components/ui/*`.
- **Backend:** Supabase — PostgreSQL with Auth and Row-Level Security; RLS
  policies and triggers live in the migrations. The base schema is split into
  domain migration files under `supabase/migrations/` (types, core, orders,
  products, catalog, one file per department's product tables, audit,
  duplicate_order); everything after that baseline is a dated
  migration on top of it, and that is the only way the schema changes (see
  "Schema changes go through migrations" above). `supabase/seed.sql` holds catalog
  master data; `seed.dev.sql` (git-ignored) holds local demo data. Four edge
  functions, for what the browser cannot do: `manage-users` (create/delete
  auth accounts), `send-email` (drains the email queue; called by the
  database's cron job with the service-role key only), `email-webhook`
  (receives the mail provider's delivery reports) and `customer-approval`
  (the server half of the customer's approval page: reads a request, streams
  its proofs, records the decision). The last two run without JWT
  verification — the report's signature, or the link's token, is checked
  instead. The email system is documented in the vault note *Email runtime*.
  **A mail is German**, whoever caused it and whatever their language: the
  default wording of every `email_settings` row, the fixed texts of the
  templates and what the functions fill in. The product's name in a mail is
  the catalog's German one, which the functions read from
  `supabase/functions/_shared/productTypeNames.ts` — generated from the
  glossary by `npm run i18n:functions`; `npm run lint` fails when it is
  stale.
- **Customer app:** the customer-facing pages live in their own repository,
  `markus/customer-app`, beside this one — a static Next.js export with no
  secret, which talks only to `customer-approval`. Its first page is the
  approval page the approval mail links to (`/approval#<token>`); the
  request and answer shapes are
  `supabase/functions/customer-approval/contract.ts`, which that repository
  mirrors by hand in its `lib/api.ts` — a change here is a change there. The
  page is German or English, from its own catalog (`lib/messages.ts`), and
  sends its language as `lang`; the function answers with the product's name
  in it, German when none is sent. Its
  e2e suite runs against this repository's local Supabase and is what
  catches the two drifting apart.
- **Client:** [src/supabase.ts](src/supabase.ts) (`createClient`); generated
  types in [src/types/supabase.ts](src/types/supabase.ts), app-facing aliases
  in [src/types/database.ts](src/types/database.ts).
- **Service layer:** DB access goes through `src/services/*`; components read
  and mutate through the hooks in `src/queries/*`, never `supabase` directly.
- **Desktop shell:** **Electron** (`electron/` — main, preload, IPC, custom
  app protocol, deep links, window state, Sentry). The renderer is the Vite
  bundle; the preload exposes a small typed bridge as `window.pam`
  ([src/types/electron-api.d.ts](src/types/electron-api.d.ts)): reveal a path
  in the file manager, pick files, read a linked file (the approval proof
  upload), open external URLs, and deep-link callbacks. The app must still run in a plain browser tab for development;
  code that needs the bridge checks for `window.pam` and degrades with a
  toast.
  The main process words nothing: a call that fails answers with a code and
  the values its sentence needs (`electron/failures.ts`), which the renderer
  words from the text catalog through
  [`desktopFailureMessage`](src/lib/desktopFailure.ts), and a native dialog
  takes its title as an argument of the call. A failed backup delivery is
  stored in `backup_jobs.last_error` the same way — the code and its values —
  so the backup list reads in each reader's language.
- **Deep links:** the `pam://` scheme. `pam://order/<uuid>` opens that order
  (parked in main until the renderer has a session); `pam://auth/…` completes
  the Google OAuth PKCE flow that runs in the system browser.
- **Target platform:** desktop only. No mobile/touch support, but **small
  laptops (~1075px wide) must be usable**; see "Responsive layout" below.
- **Testing:** Playwright end-to-end tests under `e2e/` drive the built
  Electron app against a local Supabase (`npm run test:e2e`). The fixture in
  `e2e/fixtures/electron.ts` launches one app per worker with a throwaway
  profile.

## UI Layout

[`App.tsx`](src/App.tsx) mounts the providers (toast, confirm, forced password
change), the top [`AppNavbar`](src/components/AppNavbar.tsx), and the active
view. There is **no router**: the view and the active order/product selection
live in [`navigation.context.tsx`](src/context/navigation.context.tsx)
(`AppView`: `orders`, `production`, `stampStock`, `textileStock`, `history`,
`auditExport`, `settings`, `profile`, `releaseNotes`); the navbar's logo
opens the orders view. Orders and production are for everyone; the stock
views, the history page, the business audit export and settings are
admin-only, and the user-management section inside
settings is super-admin only. The audit export has no navbar link: it is an
entry of the account menu ([`NavbarUserMenu`](src/components/NavbarUserMenu.tsx)),
rendered for admins only.

### The orders view

[`OrderWorkspace`](src/pages/OrderWorkspace.tsx) renders the login layout
without a session, otherwise a two-column shell:

| Column | Component | Role |
|--------|-----------|------|
| Left   | [`OrderSidebar`](src/components/OrderSidebar.tsx) | Search + filters (status, department, deadline/intake ranges), order list with selection, per-order menu (duplicate / delete quote), "+ New Order" ([`NewOrderDialog`](src/components/NewOrderDialog.tsx)). Archived orders are listed only while the header's *Show archived* toggle is on, except billed ones, which appear whenever Billed is ticked; the default status filter ticks every status, so completed orders stay in the feed. There is no assignee filter here — finding one's own work is what the production view is for. |
| Centre | [`OrderDetails`](src/components/OrderDetails.tsx) | Order header (number, customer, lifecycle button, archive/cancel actions), one row with the order tabs' buttons and the order settings (deadline, delivery, priority, payment), then the order tabs: *Products* — [`ProductList`](src/components/ProductList.tsx) (an add-product menu with a department per entry, one row per product with status dot and right-click menu, plus the row of a product being added) next to the active product's [`ProductDetail`](src/components/ProductDetail.tsx) or the [`ProductDraftPanel`](src/components/products/ProductDraftPanel.tsx) of a product being added —, *History* ([`OrderHistory`](src/components/OrderHistory.tsx)) and *Emails* ([`OrderEmails`](src/components/OrderEmails.tsx): the order's mails waiting, sent — with what the provider reported of them — and failed; read-only). A customer whose address bounced is flagged beside the email in the header. The header's row holds the customer name, the order number, the contact details and the order actions; the row below it starts with the order tabs' buttons and continues with the settings. A quote shows a banner above the row with *Start processing*, which slides away once the order is started. |

`ProductDetail` shows the product header — one row: status badge, assignee,
the [`ProductReleaseButton`](src/components/ProductReleaseButton.tsx) and a
menu holding the PDF and the delete-or-cancel action —, the
[`ProductProductionBanner`](src/components/ProductProductionBanner.tsx) naming
what holds the product (short of stock, waiting on an approval), and the product tabs: *Basic info* (the type's
own form, inline — read-only until *Edit*, with `QuickTimeLog` at its bottom;
[`ProductBasicInfo`](src/components/products/ProductBasicInfo.tsx)), *Time
logs*, *Settings* (separate deadline/delivery/priority overrides;
[`src/components/productDetail/`](src/components/productDetail/))
and *Files* ([`OrderFiles`](src/components/OrderFiles.tsx)). The files belong
to the order; the tab sits on the product so the production view, which shows
only a product, has them too. It shows *This product*'s files by default and
*Whole order* at a switch; the product scope ticks proofs for a customer
approval, sends them through
[`ApprovalRequestDialog`](src/components/productDetail/ApprovalRequestDialog.tsx)
and lists every round below, where an answer given by phone is recorded and an
open round withdrawn. Every workflow action lives in the header of the order or
the product (or the product list's context menu), the approval request on the
*Files* tab excepted. The automatic status steps are the database's (see
"Status"); the view only shows them.

The view follows the database live. While it is mounted,
`useOrdersViewLiveRefresh` ([`orderQueries`](src/queries/orderQueries.ts))
holds a realtime subscription on `orders` and `products` and refetches the
order lists, the changed order, its products and its history on any change,
whoever made it. A product form being edited keeps its input: TanStack Form
takes new defaults only while the form is untouched. A product's spec, its
files and its time logs are not followed.

### Row flags and due dates

The order sidebar, the product list and the production feed share their row
markers. [`Flags.tsx`](src/components/Flags.tsx) holds the red icon flags,
all the same colour and told apart by shape: *missing information*
(`isMissingInfo`), *deadline missed* (`isDeadlineMissed`) and *high
priority* (effective priority for a product). An order row carries a
product's flag when any of its products does. [`DueDate`](src/components/DueDate.tsx) renders a
row's deadline as "Due today" (red), "Due tomorrow" (orange) or "Due Sep
28th" (`formatDateHuman` in [src/lib/formatDate.ts](src/lib/formatDate.ts)),
with the exact date in the tooltip.

### The production view

[`ProductionPage`](src/pages/ProductionPage.tsx) is the back office's view
of the work: the same two-column shell as the orders view, with
[`ProductionSidebar`](src/components/production/ProductionSidebar.tsx)
listing **products across all orders** — every non-cancelled product in
`PREPRESS` or `IN_PRODUCTION` on a non-archived order
(`productService.listProductionProducts`, `useProductionProducts`), `HIGH`
priority first regardless of date, then soonest effective deadline first. A
row shows department, customer, product number, effective deadline (as a
relative due date, see "Row flags and due dates"), status and assignee. The
header's assignee filter is the product header's `EmployeeCombobox` (one user
or *Everyone*) with a caption stating what the feed shows; every user, admins
included, starts on their own products. Selecting a row (`selectProduct` in
the navigation context) shows the product in
[`ProductionProductPanel`](src/components/production/ProductionProductPanel.tsx):
a read-only strip naming the order (customer, number, deadline, status, an
*Open in orders* button) above the same `ProductDetail` the orders view uses,
edited in place; the panel holds the same `useOrdersViewLiveRefresh` as the
orders view, so a status the database moves shows here too. The
selection is the app-wide one, so the order stays selected when switching
to the orders view. Order-level actions (lifecycle, settings, history)
remain on the orders view; the product's tabs, *Files* included, work here as
there.

### Responsive layout — one breakpoint, two strategies

The app has exactly **one breakpoint** and two layouts: *compact* (small
laptops) and *desktop*. It is defined once as `--breakpoint-desktop` in the
`@theme` block of `src/index.css` and consumed two ways:

- **CSS / Tailwind:** base styles are the compact variant; apply the
  `desktop:` variant for the roomier layout (mobile-first). Don't introduce
  other breakpoints — `sm:`/`md:`/`lg:` should only appear inside vendored
  `src/components/ui/*` code.
- **TypeScript:** `useIsMobile()` (`src/hooks/use-mobile.ts`) returns `true`
  below the same width — it reads `--breakpoint-desktop` at runtime, so the
  hook and the variant can never drift apart.

The order sidebar's width is **never content-driven**: a fixed-width column
that is narrower in compact mode (`--sidebar-width` is set in
`OrderWorkspace`; in compact mode it follows the window width between two
limits, so a small laptop gets the narrowest sidebar and a mid-sized screen a
little more). The product list is the exception: it is as wide as its widest
row needs. The shadcn
sidebar is pinned to desktop mode (no mobile Sheet overlay) since this is a
desktop-only app. In compact mode the sidebar's search and filters collapse
behind icon toggles.

The per-type product forms are a grid (`FormShell` in
`src/components/products/forms/fields.tsx`): as many columns as fit the
pane, with free text, the file picker and the actions spanning the row
(`col-span-full`). It needs no breakpoint — the column count follows the
pane's width.

Styling lives in Tailwind utilities on the components, with one deliberate
exception: **global element typography** (`h1`/`h2`/`h3`/`p` via `@apply` in
`src/index.css`) sets the app-wide type scale — original sizes at `desktop:`,
one step smaller below. Utility classes on a tag override it per site.
Legacy plain-CSS rules (remnants from before Tailwind was introduced) are
being eliminated — don't add new ones, and when you touch code that depends
on one, replace it with utilities.

### Dialogs and confirmations

**Global dialogs:** [`NewOrderDialog`](src/components/NewOrderDialog.tsx),
[`CustomerDialog`](src/components/CustomerDialog.tsx) (opened through
`useOrderWorkspace().openCustomerDialog`, mounted once by
[`order.context.tsx`](src/context/order.context.tsx)),
[`DuplicateDialog`](src/components/DuplicateDialog.tsx).
Simple confirmations (archive/cancel/delete/mark-done/release prompts) go
through the promise-based `useConfirm()` hook from
[`ConfirmDialog`](src/components/ConfirmDialog.tsx) (`ConfirmProvider` is
mounted in `App.tsx`) — don't use `window.confirm` or one-off confirm dialogs.
A prompt that needs a field of its own (the note of an approval recorded by
hand, the reason of a force release) is a purpose-built dialog beside the
feature, not an extension of this one.
Errors surface as toasts (`useToast()` from
[`Toast.tsx`](src/components/Toast.tsx)).

**A failure shows the app's own sentence, never its raw text.** Whatever a
catch block or `onError` receives goes through
[`failureMessage`](src/lib/failureMessage.ts) together with the generic
sentence of the action that failed ("The customer could not be saved.");
render code showing a failed query uses `describeFailure`, which does not
report. The helper returns the sentence of a reason the user can act on when
the failure states one — a stale view, no connection, an ended session, a
missing right, a closed approval round, a customer without an email, an
outbound booking past the stock, the sign-in service's codes — and the
generic sentence otherwise, reporting the raw failure to Sentry. A reason is
read from a stable word, never from English text: the database states it as
the exception's `HINT` (`RECORD_CHANGED`, `NOT_ALLOWED`,
`APPROVAL_REQUEST_CLOSED`, `CUSTOMER_EMAIL_MISSING`, `STOCK_EXCEEDED`,
`INSUFFICIENT_STOCK`), `manage-users` as the `code` of its answer. A new
refusal the user can act on gets a hint in its migration and a sentence in
the helper; one that only a defect can cause gets neither. An error thrown
by the app's own code with a sentence for the user is a `UserMessageError`
and is shown as it is. The sentences are listed in the Notion page *Error
messages*.

### Auth and roles

[`Login`](src/components/Login.tsx) offers email/password
(`signInWithPassword`) and Google sign-in; on desktop the OAuth flow runs in
the system browser and returns through the `pam://auth` deep link
([`authService`](src/services/authService.ts)). Without a session the app
renders only the login layout; a user flagged for a forced password change
gets [`ChangePasswordDialog`](src/components/ChangePasswordDialog.tsx) first.

Roles (`user_role` enum, table `users`): `EMPLOYEE`, `ADMIN`, `SUPER_ADMIN`
(hierarchical — `useIsAdmin()` in [`userQueries`](src/queries/userQueries.ts)).
Admin-only actions in the orders view: force-release a product, reopen a
finished order, log time on someone else's behalf or delete a time log.
Anyone may assign or reassign a product. Account creation/deletion goes through
the `manage-users` edge function, which refuses to delete an account named on
a history entry (the entry's link onto `users` restricts; the person is part
of the record); role changes are plain updates on `users`,
guarded by RLS and a trigger. DB triggers backstop every role rule — the UI
only hides what the DB would reject anyway.

**Developer accounts.** A super admin who signs in to the shop's database to
debug should never be handed work. The user-management section has a
*Developer* switch per account (`users.is_developer`, changeable by super
admins only, a super admin row only by the account itself); the
`EmployeeCombobox` leaves flagged accounts out of every picker (product
assignee, production filter, time logs, department defaults) unless one
already holds the value shown. The flag is per database, so a local
database simply leaves it off.

**Product assignment.** A product starts unassigned; whoever intakes the order
usually does not work on it. Each department can name a default assignee
per stage (`department_default_assignees`, one user for `PREPRESS` and one
for `IN_PRODUCTION`, set on the settings page). The moment a product enters one
of those statuses — by automatic promotion, release, force release, or
going back to pre-press — the `fn_assign_stage_default_assignee`
BEFORE UPDATE trigger hands it to that stage's default, whoever held it
before; without a default the assignee stays. Either way — the handover or a
reassignment by hand — the `products` history trigger records
`ASSIGNEE_CHANGED` with both users' ids and names; a handover shares its
action id with the step that caused it.

### Full-page views

`StampStockPage` ([src/pages/StampStockPage.tsx](src/pages/StampStockPage.tsx))
— stamp models, ink colours, stock bookings and the movement list (the
stock entries of `history`);
`TextileStockPage` ([src/pages/TextileStockPage.tsx](src/pages/TextileStockPage.tsx))
— textile master data (brand → model → variant) and variant stock;
`HistoryPage` ([src/pages/HistoryPage.tsx](src/pages/HistoryPage.tsx)) —
every `history` entry, the customer entries and stock bookings that have no
order included, newest first and loaded a page at a time
(`historyService.listEntries`, `useHistoryFeed`), narrowed in the database by
date range, person, event and record (an order, a customer — its own entries
and its orders' —, a stock item or a file, found through one search); each
line names its record beside the sentence, and an order or product number
opens it in the orders view;
`AuditExportPage` ([src/pages/AuditExportPage.tsx](src/pages/AuditExportPage.tsx))
— the business audit export: a period (whole days, the previous calendar
year to start with, picked in `DateRangeFilter`'s period variant — both ends
required, month and year selects), the nine groups of the transaction list as checkboxes,
all ticked, and the format — JSON (the document as it is) or CSV (one
semicolon-separated UTF-8 file per kind of record plus `statement.csv`, in a
`.zip` written with `fflate`; each file's columns are listed in
`columns.ts`, checked against the generated row types) or PDF (the readable
account: the statement and every transaction, worded by `historySegments`
as on the History page; `renderAuditExport`, pure, with `jspdf` as the
production sheet uses it); *Export* asks the
database for the document (`auditExportService.fetchDocument`,
`useAuditExport`) and saves the file as a browser download, which the
desktop app asks where to save ([src/lib/auditExport/](src/lib/auditExport/));
see *Business audit export* under the domain model;
`SettingsPage` ([src/pages/SettingsPage.tsx](src/pages/SettingsPage.tsx)) —
a fixed, always-visible section list on the left and the active section on
the right: *User management* (super admins;
[`UserManagementSettings`](src/components/settings/UserManagementSettings.tsx)),
*Departments* (admins; [`DepartmentSettings`](src/components/settings/DepartmentSettings.tsx),
the default assignee per department) and *Emails* (admins;
[`EmailSettings`](src/components/settings/EmailSettings.tsx), one row per
mail type in `email_settings` — on/off, delay, repeat interval, most sends,
and the mail's wording: subject and body with `{{placeholder}}` slots from
the row's list, edited in a dialog; a row is added, with its default
wording, by the migration of the feature that owns the mail, and a mail
without one is not sent) and *Customer approval* (admins;
[`ApprovalSettings`](src/components/settings/ApprovalSettings.tsx), the
approval link's validity and how long proofs are kept after billing, from
`customer_approval_settings`) and *Record retention* (admins;
[`RecordRetentionSettings`](src/components/settings/RecordRetentionSettings.tsx),
how many years every record is kept before it is erased, from
`record_retention_settings`, a change confirming first; below it what the
next run would erase, when the erasure last ran, and the runs of
`record_erasure_runs` that erased something) and *Translations* (admins;
[`TranslationSettings`](src/components/settings/TranslationSettings.tsx),
every text of the app with its English, its German and where it appears,
found by one search and an area filter; a row's dialog changes the German or
puts it back, see *Translation overrides* under the domain model);
`ProfilePage`. Shared stock UI
(booking fields, movement views, reorder list) lives in
[`src/components/stock/`](src/components/stock/).

## Production Departments (`department` enum)

Every order has 0…n products, each belonging to one production department.
Enum `department`: `LFP`, `COPYSHOP`, `TEXTILE`, `STAMP`, `LASER_ENGRAVING`,
`OTHER` (display labels and product-number abbreviations in
[`src/lib/departmentLabels.ts`](src/lib/departmentLabels.ts)).
Each department contributes a set of per-type forms and per-type Zod schemas:

| Department | Forms | Schemas |
|---------|-------|---------|
| LFP (large format) | [`forms/lfp.tsx`](src/components/products/forms/lfp.tsx) | [`schemas/lfp.ts`](src/lib/products/schemas/lfp.ts) |
| CopyShop | [`forms/copyshop.tsx`](src/components/products/forms/copyshop.tsx) | [`schemas/copyshop.ts`](src/lib/products/schemas/copyshop.ts) |
| Textile | [`forms/textile.tsx`](src/components/products/forms/textile.tsx) | [`schemas/textile.ts`](src/lib/products/schemas/textile.ts) |
| Stamp | [`forms/stamp.tsx`](src/components/products/forms/stamp.tsx) | [`schemas/stamp.ts`](src/lib/products/schemas/stamp.ts) |
| Laser | [`forms/laser.tsx`](src/components/products/forms/laser.tsx) | [`schemas/laser.ts`](src/lib/products/schemas/laser.ts) |
| Other | [`forms/other.tsx`](src/components/products/forms/other.tsx) | [`schemas/other.ts`](src/lib/products/schemas/other.ts) |

There is **no per-department section component**: a detail view shows one
product, so there is nothing to list. What those sections owned is now two
lookups that both hosts read —
[`productTypes.tsx`](src/components/products/productTypes.tsx) maps a type to
its form (`FORM_BY_TYPE`), and
[`productTypeLabels.ts`](src/lib/productTypeLabels.ts) holds the types each
department offers and their labels (`PRODUCT_TYPES_BY_DEPARTMENT`,
`productTypeLabel`, shared with the PDF sheet). The two hosts are
[`ProductDraftPanel`](src/components/products/ProductDraftPanel.tsx) (the form
of the type being added, on create) and
[`ProductBasicInfo`](src/components/products/ProductBasicInfo.tsx) (the same
form, on the detail view's first tab). Creating through the type's own
validated form is deliberate: it keeps the invariant that a stored product has
a valid spec.

**Adding a product starts a draft.** The add-product menu lists the
departments, each unfolding its product types in a submenu (a single-type
department skips it);
picking one starts a **draft product** — `productDraft` (department + type) in
[`navigation.context.tsx`](src/context/navigation.context.tsx), mutually
exclusive with `activeProductId`. The draft shows as a dashed row in
`ProductList` and as its type's form where `ProductDetail` would be. It has no
workflow header and no tabs, since assignee, status, release, PDF, time logs,
settings and files all act on a persisted row. Save validates the type's Zod
schema, saves the product through `save_product`, and selects the new product; Cancel drops the
draft and the previous product is reselected. **The draft is derived for the
list and nothing else** — it never enters `useProductsByOrderId`, whose data
also drives `areAllProductsDone`, so an unsaved product cannot hold an order
open; the database, which finishes an order, never sees it either.

## Domain Model

- **Customer** — table `customers` (`name`, `email`, `phone`, `note`, address
  fields, `is_archived`, `email_bounced_at`). Created/edited via `CustomerDialog`; searched by
  `ilike` on `name` (only `is_archived = false`). Every customer has a name
  and an email or phone, neither blank — two check constraints hold it, so
  the contact a product needs to reach pre-press can be changed but not
  removed.
  `email_bounced_at` is set by the `email-webhook` function when a mail to the
  current address bounces and cleared by a trigger when the address changes;
  it is a flag in the order header and in `CustomerDialog`, not a gate —
  `isMissingInfo` does not read it.
- **Order** — table `orders` (`order_number` from a DB counter, `customer_id`,
  `status`, `deadline`, `delivery` (`PICKUP`|`SHIPPING`), `priority`
  (`NORMAL`|`HIGH`), `payment_method` (`INVOICE`|`CASH`), `billing_note`,
  `is_archived`, `billed_at`, `created_by`, `created_at`). `billed_at` is kept
  by a trigger — stamped when the order becomes `BILLED`, cleared otherwise,
  never written by the client — and starts the retention of its approval
  proofs. **An order keeps its customer**: chosen when the order is created,
  and the order's record guard refuses any later change of `customer_id` by
  an app login, whatever the status. **Every order has a deadline**: the column is `NOT NULL`, and the
  deadline can be changed but never removed (`DeadlinePicker` always holds a
  date). A new order is created as a quote with its deadline one week from
  today, and a duplicate starts with the same default in its dialog
  (`defaultOrderDeadline` in [src/lib/formatDate.ts](src/lib/formatDate.ts) —
  a local date computed by the app, not a DB default). The header fields save on
  change, one field per save; the database records each changed field as a
  `SETTINGS_CHANGED` history entry.
- **Product** — table `products`, the unit of work: one object carrying both
  the production workflow and the specification (the typed child tables
  below). Workflow half: `product_number` (`<order_number>-<DEPT>-<NN>`,
  assigned by a DB trigger from `product_number_counter`, never by the
  client), `order_id`, `department`, `status`, `deadline` / `delivery` /
  `priority` (**nullable = inherit from the order**; `resolveEffectiveProduct`
  in [src/lib/productShared.ts](src/lib/productShared.ts) resolves the
  effective values), `assignee_id`, `is_cancelled`, and `approved_request_id`
  (the approval round it went into production on; the rounds themselves are
  the *Approval requests* below). Spec half:
  `type` (the child-table discriminator), `quantity`, `notes`, `sort_order`
  (ordering the products within their order).
- **Time logs** — table `product_time_logs`: worked-time entries per product
  (`minutes` > 0, `created_at`). `user_id` = the employee the time is
  attributed to; `created_by` = who wrote the row. Time is logged only while
  the product is worked on, from pre-press until done: a product in setup can
  still be deleted, and a done product or any product on a finished or billed
  order is part of the record, so the database refuses a log on either
  (`fn_refuse_time_log_outside_work`) and the app offers none. Employees log as
  themselves; only admins may log on someone else's behalf or delete a log
  (RLS-enforced). The product's total time is `SUM(minutes)` over its logs —
  there is no aggregate column. The database records every log
  (`TIME_LOGGED`, with the minutes and the attributed user); a deleted log
  takes its entry along. UI:
  [`ProductTimeLogs`](src/components/ProductTimeLogs.tsx) on the product's
  *Time logs* tab, plus `QuickTimeLog` from the same file at the bottom of the
  *Basic info* tab — the same entry form without the list, so time is logged
  where the work is looked at; service
  [`timeLogService`](src/services/timeLogService.ts).
- **Files** — table `files` (`order_id`, `display_name`, `path`, `role`
  (`PRODUCTION_FILE` | `PREVIEW` | `CUSTOMER_APPROVAL` | `REFERENCE`)).
  Attached at the **order** level via `OrderFiles` on each product's *Files* tab (drop or pick files;
  the desktop bridge resolves the real path; the file is attached to that product too), and from the shared
  [`FilePicker`](src/components/FilePicker.tsx) inside any product form, which
  links a dropped file to the order and hands it to the product in one go — as
  an attachment on the other types, as a design on a textile batch; products
  link to them through `product_files`; a customer approval round is sent over
  some of them.
  UNC-path **linking**, not upload — the files stay on the network share, and
  "open" reveals them through `window.pam.revealPath`. The one copy ever made
  is a customer approval's: the desktop app reads each proof
  (`window.pam.readFile`) and uploads it to the private `approval-proofs`
  bucket for the customer's page ([`approvalRequestService`](src/services/approvalRequestService.ts)),
  where it stays until the retention after billing runs out.
- **History** — table `history`, the one record of every transaction,
  whatever it concerns: `event_type` (`history_event` enum), `user_id`,
  `reason`, `meta`, `action_id`, and the links to the records the entry is
  about — `order_id` and `product_id`, `customer_id`, `file_id`,
  `stamp_model_id`, `textile_variant_id` — at least one of them set, every
  one `ON DELETE RESTRICT`. The database writes an entry through one
  function, `fn_write_history`, which fills in the signed-in user, completes
  a product's or file's link with its order and stamps the `action_id`: the
  entries written in one transaction share it, so an action that causes
  several entries is one action in the record. The release, force release,
  approval and mail functions write through it, as do `cancel_order`,
  `save_product`, `duplicate_order`, the stock functions (`book_stock`,
  `fn_book_production_deductions`; see *Stock* below) and one history
  trigger per table on
  `orders`, `products`, `files`, `product_files`, `product_time_logs` and
  `customers`: a record created keeps its full content (`meta.after`), a
  value changed its field, previous and next value (`meta.field` /
  `previous` / `next`), a product's spec changed the full content before and
  after (`meta.before` / `meta.after`), a cancellation the content as it
  stood (`meta.before`). The client writes no entry and cannot: no app
  role may insert into `history`, so a change whose entry cannot be written
  does not happen (the stream is
  [.plans/TRANSACTION_RECORD.md](.plans/TRANSACTION_RECORD.md)). An entry
  lives exactly as long as its record: a deletion writes no entry, and what
  may still be deleted — a product in setup, a file, a file's link to a
  product, a time log — takes its entries along (`fn_forget_history`,
  `BEFORE DELETE`), except a product whose release took stock, which is
  refused; a customer, a stock item or a user named on an entry cannot be
  deleted. Every employee reads the entries of an order; an entry
  with no order link is an admin's to read. Shown on the order's *History*
  tab (`OrderHistory`: the order's whole record, newest first and loaded a
  page at a time as the list is scrolled — `useOrderHistoryFeed` over the
  same `historyService.listEntries` —, its filters by date range, person,
  product and event applied in the database) and, all of it, on the admins'
  history page (`HistoryPage`); both word an entry through
  [`historySentences`](src/lib/historySentences.ts) and render it with
  `HistoryEntryLine`.
- **Products** — see below (the typed per-type model).
- **Textile master data** — `textile_brands` → `textile_models` →
  `textile_variants` (`color`, `color_hex`, `size`, `stock`, `sample_stock`,
  `min_stock`). A *model* is the garment ("T-Shirt #E190"), a
  *variant* one colour and size of it. Per-order textile data hangs off the
  product: a `TEXTILE_GARMENT` product is a **batch**, with one
  `textile_garments` line per model × colour × size (`origin` `SHOP_SUPPLIED`
  with a catalog `variant_id` or free-text brand/model/colour/size, or
  `CUSTOMER_SUPPLIED`) and one `textile_designs` row per design and placement.
- **Stamp master data** — `stamp_models` (with `stock`, `min_stock`),
  `stamp_ink_colors`.
- **Stock** — the `stock` of a stamp model or textile variant changes only
  together with its history entry, and the history is its only record (no
  movement tables): a manual booking from a stock page is `book_stock`
  (admins; locks the item, refuses an outbound booking past the available
  stock, writes `STOCK_BOOKED` with direction, quantity, stock before and
  after, and note), a release's deduction is `STOCK_AUTO_DEDUCTED` (see
  "Release to production"). What may be used is `fn_available_stock`: the
  stock, less a variant's `sample_stock`. Nobody with an app login writes
  `stock` directly, admins included (`fn_refuse_direct_stock_write`), so a
  new item starts at zero and its first stock is a booking. The stock master
  data is read by every employee and written by admins only (RLS). The stock
  pages' movement lists read the stock entries of `history`
  ([`stockService`](src/services/stockService.ts)).
- **Users** — table `users` (`name`, `email`, `role`, `avatar_url`,
  `is_developer`), mirrored from Supabase Auth. `is_developer` marks a
  developer account (someone debugging against the shop's database): it is
  left out of every assignee picker and grants nothing.
- **Department defaults** — table `department_default_assignees`
  (PK `(department, status)` with `status` limited to `PREPRESS` /
  `IN_PRODUCTION`, `user_id` → `users`, cascade on delete): the user a product
  of that department is handed to when it enters that stage. Readable by
  all, admin-writable; service
  [`departmentSettingsService`](src/services/departmentSettingsService.ts).
- **Approval requests** — `product_approval_requests` (one row per round of
  asking the customer to approve a proof: the message, the link's token as a
  SHA-256, the expiry, the decision and who gave it) and
  `product_approval_request_files` (the round's files and the path of each
  copy in the private `approval-proofs` bucket); `products.approved_request_id`
  names the round an approved product went into production on. Read by every
  employee, written only through the `create_approval_request`,
  `settle_approval_request` and `withdraw_approval_request` RPCs, the
  customer's page (`settle_approval_request_by_token`) and a daily `pg_cron`
  job, `fn_expire_approval_requests`, which closes every round still pending
  past its expiry. A second daily job, `fn_purge_approval_files`, removes the
  proof copies of closed rounds on orders billed longer ago than the
  retention: it stamps the file row's `purged_at` and deletes the copy
  through the Storage API (`pg_net`, URL and key from the Vault, as the email
  drain reads them). The round keeps its file rows as the record; the
  customer's page serves a purged file no more, and the *Files* tab strikes
  it through. The four mails they cause (`approval-request`,
  `approval-decided`, `approval-withdrawn`, and `approval-expired` to the
  shop's inbox) are templates of the email runtime. A customer who clicks
  *Please contact me* on the page asks for changes with a fixed note,
  `CONTACT_ME_NOTE` of the contract: a marker, which the app
  ([`approvalNoteText`](src/lib/approvalNote.ts)) and the mail word in place
  of showing it.
- **Customer approval settings** — table `customer_approval_settings`:
  exactly **one row** (a boolean primary key held true) with `expiry_days`
  (how long an approval link stays valid, stamped onto each request) and
  `retention_days` (how long proof copies are kept after billing, read when
  the purge runs), each
  `NOT NULL` with its default and a check of at least one day. Readable by
  all, admin-updatable; nobody inserts or deletes. Service
  [`customerApprovalSettingsService`](src/services/customerApprovalSettingsService.ts).
- **Translation overrides** — the app's texts ship in the code, per
  language (`src/i18n/locales/{en,de}/`); the English is fixed, the German is
  the shop's to adjust. `translation_overrides` holds one row per text an
  admin reworded (`key` — the text's key in the catalog —, `german`, and
  `updated_by` / `updated_at`, kept by a trigger); read by every employee,
  written by admins (RLS). While someone is signed in the app lays the rows
  over its German ([`applyOverrides`](src/i18n/overrides.ts), through
  `useWordingOverrides`) and reads them again when the window regains focus;
  a row whose key the catalog does not have is ignored, and deleting a row
  puts the shipped wording back. The sign-in screen's texts are not
  adjustable. Saving refuses a German that does not keep exactly the
  placeholders of the English. Where each text appears is described per
  language in `src/i18n/descriptions/`, loaded only by the settings section.
  `send-email` reads the override of a product type's name, so a mail names
  a product as the app does. Service
  [`translationOverrideService`](src/services/translationOverrideService.ts).
- **Record erasure** — every record is erased from the database once its
  retention period has ended, and never before. The period is
  `record_retention_settings.retention_years` (exactly one row, like
  `customer_approval_settings`; default 10, checked 6–30; readable by all,
  admin-updatable, set in Settings → *Record retention*; service
  [`recordRetentionService`](src/services/recordRetentionService.ts)). A
  record is an order with everything that belongs to it, a customer with
  their own history entries, a stock entry without an order, or a mail
  without an order (the backup alerts). It is **due** once the calendar year
  of its last change (`fn_record_year`, `Europe/Berlin`) lies more than the
  period before the current year — an order's last change is its newest
  history entry, a customer's their newest own entry, and a customer is due
  only once every order of theirs is. `list_records_due_for_erasure` is that
  rule in one place (admins may call it); `fn_erase_expired_records`
  (service role only; a daily `pg_cron` job at 02:00 UTC, and the last step
  of restoring a backup) erases everything due in one transaction: the
  proof copies a due order still has in storage, then each order's history
  entries, products and the order, the stock entries, the order-less mails,
  and the customers with no order left. Each run is a row of
  `record_erasure_runs`, counts only. Backups are not touched: a record
  leaves them when the last backup holding it is deleted. The plan is
  [.plans/RECORD_ERASURE.md](.plans/RECORD_ERASURE.md).
- **Business audit export** — what an admin hands a tax auditor (GoBD data
  access): the business records and their transaction record for a period.
  Every `history` entry is recorded and protected alike; the export is the
  one place that tells a business transaction from an entry about the shop's
  internal handling. `fn_audit_export_class` is that line, the *Audit export*
  column of the Notion list *GoBD business transactions*: it names each
  entry's transaction (a `SETTINGS_CHANGED` becomes `ORDER_DEADLINE_CHANGED`
  and its kin, or `PRODUCT_SETTINGS_CHANGED`; `CANCELLED` becomes
  `ORDER_CANCELLED`) and group, leaves out `ORDER_ARCHIVED`,
  `ASSIGNEE_CHANGED`, `EMAIL_FAILED` and `EMAIL_BOUNCED`, and raises for an
  event it does not name, so a new event cannot be left unclassified.
  `export_business_audit(from, to, groups)` (admins; `STABLE`, so it cannot
  write) returns the whole document in one call: a statement (who, when, the
  period, the groups left out, the counts), the exported entries oldest
  first, and the records they name — every order whole, with its products
  and their specification, files, links, time logs, approval rounds (without
  the link token's hash) and sent mails; the customers; the stock items; the
  users named; and every record erasure run. The period is whole days in
  `Europe/Berlin`. The app formats the document
  ([src/lib/auditExport/](src/lib/auditExport/)). The plan is
  [.plans/BUSINESS_AUDIT_EXPORT.md](.plans/BUSINESS_AUDIT_EXPORT.md).

### Products — typed per-type tables

The specification half of a product is modelled supertype/subtype
(class-table inheritance):

- **Parent `products`** — the workflow columns above plus `department`,
  `type` (discriminator), `quantity`, `notes`, `sort_order`, `created_at`.
- **One typed child table per product type** (30 of the 31 types: 7 CopyShop,
  9 Stamp, 8 LFP, 5 Laser, 1 Other), PK = FK to `products` (`product_id`),
  holding that type's English spec columns. The `type` value selects the child
  (e.g. `POSTER` → `poster_products`, `TRODAT_PRINTY` →
  `trodat_printy_products`).
- **TEXTILE is the deliberate exception**: its single type `TEXTILE_GARMENT`
  is a *batch*, so instead of one child row it owns many `textile_garments`
  lines (one per model × colour × size, each with its own quantity — the
  parent `quantity` stays NULL, the batch total is their sum) and its
  `textile_designs` (one per design and placement; a design is declared once
  and holds for every line). This is the only 1:n child.
- **`product_files`** — M:N file links on the parent (`product_id` →
  `products`, `file_id` → `files`).

**Code contract:** [src/types/product.ts](src/types/product.ts) defines
`LoadedProduct` — a union of the 30 single-child arms (parent + typed `child`)
and the textile arm (parent + `garments[]` + `designs[]`) — plus
`ProductWriteInput`, the `ChildTable` union, `CHILD_TABLE_BY_TYPE` /
`childTableForType()` (which throws for textile, as it has no single child)
and the `isSingleChildProductType` guard for callers that can see either
shape. [`productService`](src/services/productService.ts) is the only product
service and owns both halves: the workflow (`setStatus`, `cancel`,
`listProductionProducts`) and the spec
(`getLoadedByOrderId` / `getLoadedById`, `saveProduct`, `deleteProduct`
(cascade) and the `product_files` helpers). A product is created and its
spec changed through the `save_product` RPC only — parent, children and the
history entry in one transaction, the children replaced by the rows handed
in; the database refuses an app role's direct insert into `products`, a
direct write to its spec columns (`department`, `type`, `quantity`, `notes`)
and any direct write to a child table, and `save_product` itself refuses a
product on a closed order or one awaiting approval, in production or done. Validation is **one Zod schema per
product type** under [src/lib/products/schemas/](src/lib/products/schemas/),
registered in [`registry.ts`](src/lib/products/registry.ts) (`SCHEMA_BY_TYPE`
covers all 31 types; `validateProduct` is the single entry point). Each
schema also owns the flat-form → child-row mapper, and a drift assertion ties
its inferred shape to the generated child table type — add a column in the
migration, regenerate types, and the schema fails to compile until updated.

### Status (Order & Product)

Orders and products have **separate, independent lifecycles**; the only
coupling is that products cannot leave setup while the order is still a
quote.

**Order lifecycle** (`order_status`): `QUOTE` → `IN_PROGRESS` → `FINISHED` →
`BILLED`. Every transition is **manual**, through the single lifecycle button
in the order header ([`OrderDetails`](src/components/OrderDetails.tsx)), with
one automatic step: an invoice order finishes on its own when its last
product is done.

- *Start processing* (`QUOTE` → `IN_PROGRESS`).
- **Automatic finish** (`IN_PROGRESS` → `FINISHED`) — the moment every
  non-cancelled product of an invoice order is `DONE` (a product marked done,
  or the last open one cancelled or deleted), the order moves to `FINISHED` by
  itself, in the same write: a trigger on `products` calls
  `fn_finish_order_if_done`, and the order's status trigger writes
  `ORDER_FINISHED` under the name of whoever's change it was — the same entry
  *Mark finished* gets. It fires on those events only, so a reopened order
  stays open until something changes again.
- *Mark finished* (`IN_PROGRESS` → `FINISHED`) — the manual fallback, offered
  only once every non-cancelled product is `DONE` (e.g. after a reopen).
  **Cash orders skip `FINISHED`** and never auto-finish: their action is
  *Finish & close*, which goes straight to `BILLED` and archives — that step
  records the cash payment, which the last product being done says nothing
  about.
- *Mark as invoiced* (`FINISHED` → `BILLED`) — archives the order; it stays
  listed (and selected) as billed.
- Admins may *reopen* a finished order (`FINISHED` → `IN_PROGRESS`).
- Finished/billed orders are read-only: no new products, no spec edits.
- Archive (hide) and cancel are offered in any non-billed state. Cancel is
  `cancel_order`: every product cancelled and the order archived in one
  transaction, recorded as one action; the database refuses it on a finished
  order that still has a product to cancel, whose products are part of the
  record. A quote can be deleted outright from the sidebar.

**Product workflow** (`product_status`): `IN_SETUP` → `PREPRESS` →
`IN_PRODUCTION` → `DONE`, with `AWAITING_APPROVAL` between pre-press and
production for a product whose customer has been asked to approve a proof:
only `create_approval_request` moves a product in, only the request closing
(approved, changes requested, expired, withdrawn — one trigger,
`fn_approval_request_closed`) moves it out, and while it waits its spec and
settings are locked by the database. The app asks from the product's *Files*
tab (`approvalRequestService`, `src/queries/approvalQueries.ts`); once asked,
the newest round gates the release to production (see "Customer approval"
below). The stream is
[.plans/CUSTOMER_APPROVAL.md](.plans/CUSTOMER_APPROVAL.md).
The rules live in one place each:

- **Completeness** — [src/lib/productShared.ts](src/lib/productShared.ts):
  `isProductComplete` (the effective settings valid — deadline,
  delivery and priority always resolve from the order; nothing is required
  while the order is a quote),
  `isDeadlineMissed` (derived warning, never a gate: an open product whose
  effective deadline lies strictly before today, local time), `isMissingInfo`
  (derived warning, never a gate: a product in pre-press or production with
  nobody assigned — `isMissingAssignee`, which also rings the product
  header's assignee picker — or a product in production that fails
  completeness). The rules are the same for every
  department and product type — there is no free-form exception. The
  product's *specification* is not part of completeness: the per-type Zod
  schema runs in the form, not in the gate.
- **Automatic `IN_SETUP` → `PREPRESS`** — the database's, the only way
  from setup into pre-press, and **one-way**: `fn_apply_automatic_status`
  promotes a ready product (`fn_product_ready_for_prepress`), whatever its
  department, in the transaction of the change that caused it — an order's
  status, deadline or customer, a product created or its deadline changed, a
  customer's name, email or phone (every open order of theirs). So starting
  processing promotes every ready product at once. The promotion writes
  `PREPRESS_READY` under the name of whoever's change it was. **A product
  that has left setup never returns to it**: nothing moves it back, whatever
  changes afterwards, and what made it ready — the order's deadline, the
  customer's name and contact — cannot be emptied. A past deadline plays no
  part. `fn_refuse_direct_release` refuses an app role's own move between
  setup and pre-press.
- **Manual advance** — [`useProductRelease`](src/hooks/useProductRelease.ts),
  shared by the header's `ProductReleaseButton` and the product list's context
  menu: *Release to Production*, *Mark product as done*. Each confirms first;
  the database records the step — `PRODUCTION_READY_SET` from the function
  that performs the release (see "Release to production"), `MARKED_DONE` from
  the status trigger. A product in setup offers no advance (it moves on
  its own), nor does a product awaiting approval. *Go back to Pre-Press*, on
  the production banner, is the one way back; the database records it as
  `RETURNED_TO_PREPRESS`, and the product stays in pre-press whatever it
  lacks — a force release is not undone by a later step.
- **Removal** — [`useProductRemoval`](src/hooks/useProductRemoval.ts): a
  product in setup is deleted; past setup it is cancelled (kept for history);
  once in production or done it can be neither. Cancelling a product awaiting
  approval withdraws its open round first.
- **Force release** — admins can push a stock-blocked or an
  approval-blocked product (newest round changes requested, expired or
  withdrawn) straight into production — from the release button's dropdown —
  through `force_release_to_production`; a reason is required and recorded as
  `EMERGENCY_TRIGGERED`. A product awaiting approval is the one it never
  moves: the request closing is its only way out.

## Workflow specifics

- **Release to production** (`PREPRESS` → `IN_PRODUCTION`) is the
  database's: the only ways into `IN_PRODUCTION` from the client are the
  security-definer functions `release_to_production` (everyone: checks
  pre-press, completeness, the newest approval round and stock) and
  `force_release_to_production` (admins, a reason required), each one
  transaction that decides, books and moves; the only way into
  `AWAITING_APPROVAL` is `create_approval_request`. Behind them the
  `fn_refuse_direct_release` trigger refuses either status written by
  `authenticated` directly. The app mirrors the gates so the buttons never
  offer a release the database would refuse
  ([`productionReleaseService`](src/services/productionReleaseService.ts)).
  The release books **automatic stock deductions** (only here and on an
  approval, not on "mark done") — `fn_production_deductions` lists them,
  `fn_book_production_deductions` (internal, no app role may call it) books
  them with row-locked conditional decrements and one `STOCK_AUTO_DEDUCTED`
  entry per item, linked to the item and the product; it stores no note —
  the stock pages' movement list words "Automatic on production release
  <order>" from the entry's order, in the reader's language:
  - **STAMP:** stamp-model products decrement their model (plus the matching
    replacement pad for a catalog ink colour); `TRODAT_PAD` products decrement
    their pad variant.
  - **TEXTILE:** every shop-supplied garment line with a catalog `variant_id`
    decrements that variant by the line's own quantity.
  - Insufficient stock **blocks the release**: `ProductProductionBanner` names
    the short targets, the release button is disabled while in pre-press, and
    `release_to_production` rejects atomically if a concurrent release
    consumed the stock first. A textile shortage carries its garment line id, so the batch's size
    grid highlights the short size rather than the whole batch. The admin
    **force release** bypasses the shortage: stock is floored at 0 and the
    entries record what was actually deducted.
- **Pre-press** is reached on its own, once the product is ready
  (`fn_product_ready_for_prepress`: the order past quote, an effective
  deadline, a customer with a name and an email or phone). Every order has a
  deadline and every customer a name and a contact, so in practice a product
  waits in setup only for its order to be started, and has no banner there. A
  deadline that has passed does not hold it (the row shows the deadline-missed
  flag instead).
- **Product settings overrides** — a product inherits deadline, delivery and
  priority from the order unless its "separate …" switch is on; setting an
  override equal to the order's value collapses it back to inherit. The
  deadline is locked once the product is in production; everything is
  read-only while it awaits approval and once done.
- **Customer approval** — asked for per product, a round at a time, from its
  *Files* tab. A product never asked about is released as any other. Once
  asked, the **newest round decides**: approved, the product went into
  production by itself (`fn_approval_request_closed` books its stock with the
  shortage allowed and writes `CUSTOMER_APPROVAL_GRANTED`), and a plain
  release after it — sent back to pre-press — goes straight through; changes
  requested, expired or withdrawn, the release to production is blocked —
  the banner says why, with the customer's note — until a new round is
  approved or an admin forces it. An older approval does not count for a
  reworked proof.
- **Duplicate order** — RPC `duplicate_order` deep-copies an order (the
  selected products incl. their typed child by `type`, their `product_files`,
  and a textile batch's garment lines and designs) in one transaction; called
  from [`DuplicateDialog`](src/components/DuplicateDialog.tsx), which asks
  for the copy's deadline and pre-fills it one week out. Workflow state
  is not carried over — the copies start in setup. A file row belongs to one
  order, so the copy gets a row of its own for every file the selected
  products use (same name, path and role — both rows link the same file on
  the share) and the copied products and textile designs link those. The copy
  is recorded as a new order: its `ORDER_CREATED`, a `FILE_ADDED` per copied
  file and per link, and a `PRODUCT_CREATED` per product, as one action.
- **Record protection** (GoBD) — a record once in processing is neither
  deleted nor silently altered, and the database is what holds that: one
  `fn_refuse_*_record_change` guard per table (`orders`, `products`,
  `files`, `product_files`, `product_time_logs`, `history`), each a
  `BEFORE` trigger that refuses the write for every app role and exempts
  the owner and `service_role` as the other guards do. An order is never
  deleted by the client directly — the sidebar's quote delete calls
  `delete_quote`, which refuses any other status and removes the quote's
  history in the open (the history FK onto orders restricts rather than
  cascades): its products and files first, so that each takes its own
  entries along and a product that took stock refuses the delete, then the
  order's remaining entries, then the quote. Past that: a product is deleted only in setup on an open
  order; an order's customer never changes; once an order is
  `FINISHED`/`BILLED` its other billing-relevant columns
  (number, dates, payment, delivery, deadline, priority), its
  files and its products' workflow columns are locked, `BILLED` is final,
  and only archiving, the billing note and the lifecycle out of `FINISHED`
  stay open; a product's file links lock from `AWAITING_APPROVAL` on, a
  file linked to a released product is not deleted, and a time log is
  deleted only while the product is open. The client hides what the
  database would refuse — a refusal reaches a user only through a stale
  view. The protection lasts for the record's retention period, which ends
  in its erasure (see *Record erasure* under the domain model); the
  erasure runs as the owner and changes none of the guards. The plan is the
  vault note *GoBD record protection*.
- **PDF production sheet** — one sheet per product, from the product header
  ([`src/lib/pdf/productionSheet.ts`](src/lib/pdf/productionSheet.ts)): a
  label/value list of the product's set spec fields, with a textile batch's
  garment lines and designs as two tables, headed by the product's
  **effective** deadline, delivery and priority. Fetching is split from
  layout — `renderProductionSheet(data)` is pure and takes every lookup
  pre-resolved. It prints in the language of the person who prints it; the
  dates are German in both (`formatDateDe`).

## Key Files (selection)

| Path | Role |
|------|------|
| [`src/App.tsx`](src/App.tsx) / [`src/context/navigation.context.tsx`](src/context/navigation.context.tsx) | Providers, navbar, view switch, active order/product selection, deep-link pickup |
| [`src/pages/OrderWorkspace.tsx`](src/pages/OrderWorkspace.tsx) | Session gate + the two-column orders shell |
| [`src/pages/ProductionPage.tsx`](src/pages/ProductionPage.tsx) / [`src/components/production/`](src/components/production/) | The cross-order product feed (pre-press + production) with the assignee filter, and the selected product's detail beside it |
| [`src/pages/SettingsPage.tsx`](src/pages/SettingsPage.tsx) / [`src/components/settings/`](src/components/settings/) | Settings shell with section list; user management and department defaults |
| [`src/components/OrderDetails.tsx`](src/components/OrderDetails.tsx) | Order header, lifecycle actions, settings row, product list + detail host |
| [`src/components/ProductDetail.tsx`](src/components/ProductDetail.tsx) / [`src/components/products/`](src/components/products/) | The product's header and tabs; the per-type forms, the draft panel of a product being added and the Basic info tab |
| [`src/hooks/useProductRelease.ts`](src/hooks/useProductRelease.ts) / [`useProductRemoval.ts`](src/hooks/useProductRemoval.ts) | Every product workflow rule, shared by button and context menu |
| [`src/lib/productShared.ts`](src/lib/productShared.ts) | Inheritance + completeness (`resolveEffectiveProduct`, `isProductComplete`, `isDeadlineMissed`, `areAllProductsDone`) |
| [`src/lib/failureMessage.ts`](src/lib/failureMessage.ts) | What the app says when something fails: the reasons it recognises, their sentences, `failureMessage` / `describeFailure` |
| [`src/lib/statusLabels.ts`](src/lib/statusLabels.ts) / [`departmentLabels.ts`](src/lib/departmentLabels.ts) / [`productTypeLabels.ts`](src/lib/productTypeLabels.ts) | Display maps: status labels/colours, department labels + abbreviations, product-type labels |
| [`src/types/product.ts`](src/types/product.ts) | Typed product model: `LoadedProduct`, `ProductWriteInput`, `ChildTable`, `CHILD_TABLE_BY_TYPE` |
| [`src/lib/products/registry.ts`](src/lib/products/registry.ts) | Per-type Zod schema registry, `validateProduct` |
| [`src/lib/pdf/productionSheet.ts`](src/lib/pdf/productionSheet.ts) | The per-product production sheet (fetch + pure `renderProductionSheet`) |
| [`src/types/database.ts`](src/types/database.ts) | App-facing row/enum aliases over the generated `supabase.ts` |
| [`src/types/supabase.ts`](src/types/supabase.ts) | Generated DB types (regenerate after migrations) |
| [`src/services/productService.ts`](src/services/productService.ts) | The product, both halves: workflow (status, assignee, the production feed) and spec (parent + typed child, file links, textile lines and designs) |
| [`src/services/orderService.ts`](src/services/orderService.ts) | Orders: list, filters, lifecycle, `duplicate_order` |
| [`src/services/productionReleaseService.ts`](src/services/productionReleaseService.ts) | Stock requirements and shortage check (for the banner and the size grid), `release_to_production` / `force_release_to_production` |
| [`src/services/textileService.ts`](src/services/textileService.ts) / [`textileMasterDataService.ts`](src/services/textileMasterDataService.ts) | Textile catalog lookups for the batch editor + master data |
| [`src/services/historyService.ts`](src/services/historyService.ts) | History events |
| [`electron/`](electron/) | Main process: window, app protocol, deep links, IPC bridge, updater |
| [`.plans/DB_RENAME_MAP.md`](.plans/DB_RENAME_MAP.md) | German→English schema map (authoritative) |

## Notes for Developers

- The application architecture (navbar + view switch, sidebar + order
  details shell, the product as the unit of work, manual order lifecycle with
  automatic product pre-press, file linking instead of upload, products as
  parent + typed child tables) is fixed; no restructuring intended.
- The colour system is centralised in `src/index.css` as CSS variables — consume
  the tokens, don't hardcode colours.
- A schema or master-data change is a new migration
  file, verified locally and by the e2e suite, followed by regenerated types
  — never a dashboard edit or a change to an applied migration.
- **Open refactor stream** (see `.plans/`): value-rename of stored enum strings
  to English. Don't fold it into unrelated work.
- Business and client-facing documentation is in Notion (`pam` → *App
  documentation*), process maps in the Obsidian vault `Print And More/`;
  neither is in this repo. Read the relevant page before planning a feature
  or judging whether current behaviour is correct — it is what the client
  agreed to.
