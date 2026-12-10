# النظام المحاسبي — Law Firm Accounting (Frontend)

Bilingual accounting frontend for a UAE law firm (عادل آل علي للمحاماة والاستشارات القانونية): Arabic
(right-to-left, the default) and English (left-to-right), switchable at any time. Currency **AED**,
**5% VAT** (effective 1 Sep 2026, quarterly periods anchored on March).

This repository is the **frontend only**. Every screen reads and writes through repository interfaces;
today they are backed by an in-browser mock database (localStorage + fake latency). Plugging in a real
backend means writing one HTTP class per repository; see
[Plugging in a real backend](#plugging-in-a-real-backend).

## Quick start

```bash
npm install
npm run dev            # http://localhost:5173
npm run test:run       # unit tests (vitest), see "Testing" for the Windows note
npm run build          # type-check + production build into dist/
```

| Script                  | What it does                                                    |
| ----------------------- | --------------------------------------------------------------- |
| `npm run dev`           | Vite dev server with route generation and Router/Query devtools |
| `npm run build`         | `tsc -b` then `vite build`                                      |
| `npm run preview`       | Serve the production build                                      |
| `npm run typecheck`     | `tsc -b` only                                                   |
| `npm run lint`          | ESLint, including the architecture import rules below           |
| `npm run format`        | Prettier (`format:check` in CI)                                 |
| `npm test` / `test:run` | Vitest in watch mode / once                                     |

Sign in with the demo account **`admin@firm.test`** / **`Admin@2026`**. The sign-in page has a button
that fills it in.

The browser keeps its data in `localStorage` (key `aadel-accounting-db`) and the session in
`aadel-accounting-session`. To start over, open **Settings → Data → Restore sample data**
(الإعدادات ← البيانات ← استعادة البيانات التجريبية), or clear site data.

The firm's phone, email and address in the sample data are placeholders. To seed the real ones on your
computer, create `src/mocks/seed/firm-contact.local.ts` (git-ignored, never pushed):

```ts
import type { FirmContact } from './settings'

export default { addressAr: '…', addressEn: '…', phone: '…', email: '…' } satisfies FirmContact
```

The app uses them after **Restore sample data** (or in a browser that has no saved data yet).

## What's in the app

| Area              | Screens                                                                                                                                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| لوحة التحكم       | Cash and bank with a 12-month trend, **client trust in its own card**, fiscal-year revenue, expenses and net result, fees owed, revenue vs expenses (6 or 12 months, chart or table), revenue by service, receivables aging, overdue invoices, recent activity |
| الموكلون والقضايا | Clients list and profile (cases, كشف حساب, documents, trust ledger); cases list and profile (fees, expenses, payments, profitability)                                                                                                                          |
| أمانات الموكلين   | Per-client trust balances, three-way reconciliation, deposit / spend on behalf / refund / apply to fees                                                                                                                                                        |
| المستندات         | عروض الأسعار → الفواتير (one click from an accepted quote) → سندات القبض → سندات الصرف. Each has a list, form, A4 print template and an auto-posted journal entry                                                                                              |
| المحاسبة          | دليل الحسابات (tree), القيود اليومية (drafts, posting, reversal), دفتر الأستاذ, جاري الشركاء                                                                                                                                                                   |
| التقارير          | ميزان المراجعة، قائمة الدخل، المركز المالي، كشف حساب عميل، أعمار الديون، تقرير الأمانات. A reports home with live headline figures; each report has summary tiles, date filters, CSV export and print/PDF                                                      |
| الإعدادات         | Firm details and logo, TRN, VAT and fiscal year, document numbering, a users and roles placeholder, demo data reset                                                                                                                                            |
| الدخول والحساب    | Sign-in page, signed-out users sent to it, profile (names, email, phone, job title), password change with a strength meter, language and theme, sign out                                                                                                       |
| البحث             | **Ctrl+K** or **/** opens a search palette: clients, cases, quotes, invoices, receipts, payment vouchers, journal entries and accounts (Arabic-aware matching), pages and quick-create                                                                         |

## Tech stack

React 18 · TypeScript (strict) · Vite 8 (Rolldown) · Tailwind CSS v4 · TanStack Router (file-based) / Query /
Table v9 / Form · Zod 4 · shadcn/ui on Radix · cmdk (search palette) · lucide-react · date-fns · Zustand
(UI state only) · Vitest. Font: IBM Plex Sans Arabic.

## Project structure

```
src/
├─ app/            providers, router, query client, layout shell (sidebar, topbar), route states
├─ routes/         file-based routes: thin, they wire URL params and navigation into features
├─ features/<name>/
│  ├─ api/         <name>-repository.ts (interface + REST mapping), mock-<name>-repository.ts, index.ts (swap point)
│  ├─ hooks/       TanStack Query hooks (query keys, invalidation)
│  ├─ components/  screens and widgets
│  ├─ schemas/     Zod form schemas (Arabic and English messages)
│  ├─ types.ts     feature types
│  └─ index.ts     the feature's public API
├─ domain/accounting/  pure TypeScript accounting engine + tests (no React, no I/O)
├─ components/     ui/ (shadcn), data-table/, form/, print/ (A4 layouts), common/
├─ lib/            money, dates, format, i18n, numbering, csv, tafqeet (amount in words), preferences
├─ mocks/          mock DB, seed data, posting helpers (only api/ folders may import it)
├─ styles/         Tailwind theme (light/dark), print CSS
└─ types/          shared entity types
scripts/i18n/      extract.mjs lists UI strings that are still Arabic-only; apply.mjs rewrites them from a
                   { "عربي": "English" } dictionary
```

### Rules that keep it swappable

Enforced by ESLint (`npm run lint`):

- Features import each other only through `@/features/<name>` (the public `index.ts`), never deep paths.
- Only `features/*/api` (and `mocks` itself) may import `@/mocks`. Components and hooks never see the mock.
- `src/domain` is pure: no React, no `@/mocks`, no features.
- Features are router-agnostic. Routes pass navigation in as callbacks or link components.

### Conventions

- **Money** is integer **fils** (`Fils` branded type, `src/lib/money.ts`; 100 fils = 1 AED). Never floats.
  Rates are basis points (`500` = 5%). Installment splits and VAT are rounded so parts always add up to the total.
- **Dates** are ISO `yyyy-MM-dd` strings (`ISODate`); timestamps are ISO date-times.
- **Numbers and dates** use `Intl`: `ar-AE` with Latin digits in Arabic, `en-AE` in English. Use
  `useFormat()`, `<Money>` and `<DateText>`; never format by hand.
- **Language**: every UI string carries both languages. Use `t('عربي', 'English')` in components,
  `L(…, …)` for module-level constants, `msg(…, …)` for Zod messages and `plural({…}, {…})` for counts
  (`src/lib/i18n.ts`). `npm run lint` rejects Arabic text outside those calls (rule `local/no-raw-arabic`).
  Records with an English name (`nameEn`) show it through `displayName()`. The language is a UI
  preference (Arabic by default) and switching it sets `lang` and `dir` on `<html>`.
- **Direction**: logical utilities only (`ms-/me-/ps-/pe-/start-/end-/text-start/text-end`), so one
  layout serves RTL and LTR.

## Accounting model

- Double entry everywhere. Invoices, receipts, payment vouchers, trust movements and partner deposits
  each generate a balanced journal entry. Posting is refused when debit ≠ credit.
- Posted entries are immutable. Corrections are reversal entries, and documents are corrected by
  cancelling them, which reverses their entry.
- **Client trust money (أمانات) is never firm money.** Trust bank (`14`) and trust liability (`22`)
  are tagged accounts. Every line on them names a client, and no client's trust balance may go negative.
  Trust is excluded from cash, revenue and profit, and has its own section in the balance sheet.
- Accounts carry system **tags** (`bank`, `cash`, `receivables`, `trust_bank`, `trust_liability`,
  `vat_output`, `partners_current`, …), so codes and names stay editable without breaking reports.
- The engine (`src/domain/accounting`) covers validation, posting, reversal, balances, trial balance,
  ledger and sub-ledgers (by client, case, partner), document postings, VAT, income statement, balance
  sheet and aging. It is plain TypeScript and fully unit-tested, so the backend can port it or run it
  as is (for example on Node).

## Plugging in a real backend

Each feature has exactly one swap point, `src/features/<name>/api/index.ts`:

```ts
// src/features/invoices/api/index.ts
export const invoicesRepository: InvoicesRepository = createMockInvoicesRepository()
```

The interface next to it (`invoices-repository.ts`) documents the suggested REST mapping for every method:

```ts
/**
 *   list            GET    /api/invoices?clientId&caseId
 *   issue           POST   /api/invoices/:id/issue      → number INV-yyyy-nnnn + journal entry
 *   cancel          POST   /api/invoices/:id/cancel     → reversal entry (only if unpaid)
 *   …
 */
```

### Steps

1. **Add a small HTTP helper**, for example `src/lib/http.ts`, that sends JSON, adds auth, and turns
   error responses into thrown errors. Keep validation errors in the shape the UI already shows:

   ```ts
   import { isLocalizedText, L, type LocalizedText } from '@/lib/i18n'

   export class ApiError extends Error {
     constructor(
       readonly localized: LocalizedText,
       readonly status: number,
       readonly issues: { code: string; message: string | LocalizedText }[] = [],
     ) {
       super(localized.en)
     }
   }

   export async function http<T>(method: string, url: string, body?: unknown): Promise<T> {
     const res = await fetch(url, {
       method,
       headers: { 'Content-Type': 'application/json' },
       credentials: 'include',
       body: body === undefined ? undefined : JSON.stringify(body),
     })
     if (!res.ok) {
       const data = await res.json().catch(() => ({}))
       const message = isLocalizedText(data.message)
         ? data.message
         : L('تعذّر تنفيذ الطلب', "The request couldn't be completed")
       throw new ApiError(message, res.status, data.issues ?? [])
     }
     return res.status === 204 ? (undefined as T) : res.json()
   }
   ```

   Have the server send every message in both languages, for example
   `{ "message": { "ar": "…", "en": "…" }, "issues": [{ "code": "…", "message": { "ar": "…", "en": "…" } }] }`.
   `getErrorMessage()` and `getErrorIssues()` (`src/lib/errors.ts`) already read `localized` and
   `issues`, so toasts and form errors show them in the user's language with no other changes.

2. **Implement the interface** in a new file, for example `api/http-invoices-repository.ts`:

   ```ts
   export function createHttpInvoicesRepository(): InvoicesRepository {
     return {
       list: (filter = {}) => http('GET', `/api/invoices?${new URLSearchParams(filter)}`),
       get: (id) => http('GET', `/api/invoices/${id}`),
       issue: (id) => http('POST', `/api/invoices/${id}/issue`),
       // …one line per method
     }
   }
   ```

3. **Swap it in** `api/index.ts`. Nothing else changes: hooks, query keys, cache invalidation,
   components and routes stay as they are.
4. **Use the existing tests as the contract.** Each `mock-*-repository.test.ts` describes behaviour the
   server must reproduce: numbering, blocked overdrafts, reversals and so on.

Repositories: `auth`, `accounts`, `journal` (entries, ledger, balances, statements, trial balance),
`clients`, `cases`, `trust`, `quotes`, `invoices`, `receipts`, `payments`, `partners`, `reports`,
`settings`. Three pieces exist only for the demo: `settings.resetDemo`, `auth.demoCredentials` and the
mock latency.

### Authentication

- `auth` maps to `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`,
  `PATCH /api/me` and `POST /api/me/password` (see `src/features/auth/api/auth-repository.ts`).
- Prefer an httpOnly, Secure, SameSite cookie set by the server. `getSession()` then becomes a plain
  `GET /api/auth/session`, and the mock's browser-storage code goes away.
- The root route (`src/routes/__root.tsx`) reads the session through TanStack Query and sends signed-out
  users to `/login?redirect=…`. That guard only chooses which screen to show. **The server must check
  the session and the user's role on every request.**
- When any request returns 401, clear the cached session
  (`queryClient.setQueryData(authKeys.session, null)`) and navigate to `/login`.
- The mock hashes passwords with salted SHA-256 so the demo works offline. A real server must use a slow
  password hash (Argon2id, scrypt or bcrypt) and rate-limit sign-in attempts.

### Data contract

- Amounts are **integers in fils**. Dates are `yyyy-MM-dd`. Ids are opaque strings.
- Lists return what the UI needs to render without extra calls. For example `InvoiceSummary` carries
  `totals`, `paid`, `balance` and `displayStatus` computed for today, and `JournalEntry.source` points
  back to the document that produced it.
- Reports return finished structures (`IncomeStatement`, `BalanceSheet`, `AgingReport`, `TrustReport`)
  computed on the server. The types are in `src/domain/accounting/statements.ts` and
  `src/features/reports/types.ts`. The dashboard's trend lines come from
  `GET /api/reports/positions?months=12&asOf`: month-end cash and bank, receivables and trust balances.
- Records with two names send both (`name` in Arabic, optional `nameEn`). Labels and buttons are built
  into the app; the only text the server writes for users is error messages, sent as `{ ar, en }`
  (`LocalizedText`).

### Rules the server must enforce

The UI validates the same rules for good feedback, but only the server can guarantee them:

1. Every posted entry has at least 2 lines, each line one-sided, positive, whole fils, and
   Σ debit = Σ credit. No postings to group or inactive accounts.
2. Posted entries never change. Corrections are reversals: one per entry, dated on or after the
   original, and a reversal is never itself reversed.
3. Trust: every line on a trust account names a client, and **no client's trust balance may go
   negative** (check per client, not just the shared bank account). A partner deposit or firm receipt
   never lands in the trust bank account.
4. Every line on receivables names a client. Applying trust to fees can't exceed what the client owes.
5. Numbers (`PREFIX-YYYY-NNNN`) are sequential per prefix and year and are consumed only when the
   operation succeeds. Prefixes are unique per document type.
6. VAT uses the rate and effective date in settings and is rounded per document as in
   `documentTotals()`. Supplies dated before the effective date carry no VAT.
7. An invoice with receipts allocated to it can't be cancelled. A receipt's allocations can't exceed
   its amount or any invoice's balance.
8. Active partners' profit shares total at most 100%. A partner with a non-zero current account can't
   be deactivated.
9. Concurrency: posting and numbering must run in one database transaction.
10. Authentication: every endpoint requires a valid session, and the user's role decides what they may
    do. Emails are unique. Password changes require the current password.

## Deploying

`npm run build` produces a static single-page app in `dist/`. The host must answer every app route
(for example `/reports/aging`) with `index.html`, or opening a link or refreshing a page gives a 404.
`vercel.json` does this on Vercel. Files under `/assets/` are excluded, so a missing script still
returns a real 404. On Netlify, add `public/_redirects` with `/* /index.html 200`.

## Testing

```bash
npm run test:run
```

- About 290 tests: the accounting engine, money, VAT, dates, Arabic number words, numbering, search
  ranking, navigation, password hashing, and the mock repositories for auth, journal, clients, trust,
  invoices, receipts, payments, partners, reports and settings (the behavioural contract for the
  backend).
- Tests run with `TZ=Asia/Dubai` so date logic is deterministic.
- **Windows note:** run tests from a terminal whose current folder uses the same drive-letter case as
  the path Vite resolves (VS Code opens `e:\…`). From `E:\ahmed\accountant`, Vitest fails before running
  anything with `Cannot read properties of undefined (reading 'config')`.

## Accessibility and UX

- Arabic (RTL) and English (LTR). Light theme by default; dark, or following the device, from the top
  bar or the profile page.
- Skip link, visible focus rings, focus moves to the page content after navigation, every page sets
  its own tab title, and breadcrumbs show where you are.
- Keyboard: **Ctrl+K** or **/** opens search, **Ctrl+B** collapses the sidebar, **Ctrl+Enter** saves a
  form.
- A loading bar runs along the top while a page loads.
- Forms: labels on every field, inline errors in the current language, focus jumps to the first error.
- Loading skeletons, empty states, error states with retry, a route-level error boundary, toasts.
- Charts have a table view and a palette checked for colour-vision deficiency and contrast.
- Animations stop when the OS asks for reduced motion.
- Print: A4 RTL templates for documents and reports (browser "Save as PDF").

## Known limitations

- Sign-in is a demo: one seeded administrator, sessions kept in the browser, no password reset. Roles
  aren't enforced yet, and the users and roles tab in Settings is still a placeholder.
- Data lives in one browser until a backend is connected.
- There is no year-end closing entry yet. The balance sheet shows earlier years' unclosed profit as
  "أرباح مرحّلة (لم تُقفل)" so it still balances.
- Court fees charged to a client raise the client's balance but don't appear as a line on an invoice.
- No bank reconciliation or corporate-tax computation yet (the account exists).

## Credits

- Sign-in page photo (Dubai skyline): [Unsplash](https://images.unsplash.com/photo-1512453979798-5ea266f8880c),
  under the [Unsplash License](https://unsplash.com/license). Stored as `public/brand/dubai-skyline.webp`.
