# ESTORA

A premium real estate site for a fictional international brand: a public catalog with inquiry forms, and a private admin area to run it. One full-stack project, built with Next.js 16, React 19, TypeScript and Tailwind CSS.

> **Demonstration only.** ESTORA is not a real company. Every property, price, address, availability status, testimonial and contact detail is invented. Nothing is offered for sale or rent. Photographs come from Unsplash and do not show the listings they illustrate.

## Features

- **Pages:** home, property catalog, property detail (26 listings), favorites, about, about this project, contact, privacy and terms, plus custom 404 and error pages.
- **Catalog:** search by name or location; filters for buy/rent, type, price, bedrooms, bathrooms, area and waterfront; sorting; pagination. All filters live in the URL, so searches can be shared and the back button works.
- **Property pages:** photo mosaic on desktop, swipe gallery on mobile, full-screen viewer with keyboard control, specifications, similar homes and an inquiry form.
- **Favorites:** saved in the browser with `localStorage`; no account needed. Clearing or removing can be undone.
- **Forms:** contact and inquiry messages are checked on the server, protected against spam and saved to the database.
- **Admin area** (`/admin`): create, edit, publish, archive and delete listings; upload, describe and reorder photos; read, assign and annotate inquiries; manage the team. Owners control everything; editors cannot delete or manage people.
- **Login:** no public sign-up, mandatory two-step login, limited attempts, sessions that can be revoked.
- **SEO:** per-page metadata, canonical URLs, Open Graph and Twitter cards, sitemap, `robots.txt` and structured data.
- **Security headers:** Content Security Policy, HSTS and related headers (`next.config.ts`).
- **Accessibility:** checked by axe in the browser tests; keyboard navigation, visible focus, labeled controls, native dialogs and reduced-motion support.

## Technology

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components), React 19 |
| Language | TypeScript, strict mode |
| Styling | Tailwind CSS 4, design tokens in `src/app/globals.css` |
| Animation | Motion |
| Icons | Lucide React |
| Forms | React Hook Form + Zod |
| Database | PostgreSQL, Drizzle ORM |
| Login | Better Auth |
| Photo processing | sharp; stored locally, or in Vercel Blob |
| Tests | Vitest + Testing Library; Playwright |

## Installation

Requires **Node.js 22 or newer** (developed on 24).

```bash
npm install
```

npm prints peer-dependency warnings about ESLint 10. They are harmless: linting works.

## Try it without Docker

```bash
npm run preview
```

Builds the site with a small built-in database and opens it at <http://localhost:3000>. Changes are kept in `.data/preview`. While it runs, make your login in a second terminal:

```bash
npm run preview:admin
```

Then sign in at <http://localhost:3000/admin>. You will need an authenticator app, such as Google Authenticator or Microsoft Authenticator. Run only one of this and the development server at a time. The preview is for trying things out: it is not meant for real data.

## Development

Needs [Docker Desktop](https://www.docker.com/products/docker-desktop/), which runs the real database.

```bash
npm run setup         # makes .env.local with strong random passwords
npm run db:up         # starts the database
npm run db:migrate    # creates its tables
npm run db:seed       # adds the 26 sample listings
npm run admin:create  # makes your login
npm run dev
```

Open <http://localhost:3000>. Next time, only `npm run db:up` and `npm run dev` are needed. `npm run db:seed` never changes a listing that exists, but it does add back any sample listing you deleted.

## Environment variables

[`.env.example`](.env.example) lists and explains every one. The site refuses to start, and says why, if one is missing or unsafe.

## Database

| Command | What it does |
| --- | --- |
| `npm run db:generate` | After editing `src/db/schema.ts`, writes the SQL for the change into `src/db/migrations`. Read it before applying it |
| `npm run db:migrate` | Applies new migrations. Safe to repeat |
| `npm run db:backup` | Saves everything to `.data/backups`. It holds customers' messages, so keep it private |
| `npm run db:restore -- <file>` | Restores into an **empty** database; refuses any other |
| `npm run admin:reset` | Resets a forgotten password and two-step login |

Back up before every migration. The backup commands need the PostgreSQL tools; if they are not found, set `PG_BIN` to their folder. Photos are not in the database backup: copy `.data/uploads` too.

## Testing

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript; generates route types first, so it needs no build |
| `npm run verify` | Lint, types, unit tests and browser tests, in that order |
| `npm test` | Unit, component and server tests, on a throwaway database |
| `npm run test:e2e` | Builds the site, then runs the browser tests on port 3100 |
| `npm run check:images` | Confirms every photograph still loads |
| `npm run screenshots` | Screenshots of each page at nine widths; needs the site running on port 3100 |

Browser tests use the Microsoft Edge included with Windows. To test Firefox or Safari, run `npx playwright install firefox webkit` and set `PW_BROWSER=firefox` or `webkit`. For another Chromium browser, set `PW_CHANNEL=chrome`, or run `npx playwright install chromium` and set `PW_CHANNEL=chromium`.

## Build

```bash
npm run build
npm run start
```

## Deployment

One Vercel project runs everything. Nothing is deployed yet. In order:

1. Give this folder its own Git repository. Check that `.env.local`, `.data` and `.backup` are not in it.
2. Create a hosted PostgreSQL database near your visitors, with two accounts: one that may change tables, and one for the site. Turn on automatic backups.
3. On your computer, set `MIGRATION_DATABASE_URL` (first account, direct address rather than pooled, with TLS) and `APP_DATABASE_ROLE` (name of the second), then run `npm run db:migrate` and `npm run db:seed -- --allow-remote`.
4. Create the Vercel project and a **private** Blob store in it. Set `DATABASE_URL` (second account, pooled address, with TLS), `BETTER_AUTH_URL` (the site's https address), a new `BETTER_AUTH_SECRET` and `STORAGE_DRIVER=blob`; Vercel adds `BLOB_READ_WRITE_TOKEN`. Set `NEXT_PUBLIC_SITE_URL` if there is a custom domain. The database must be reachable while building.
5. Deploy, then run `npm run admin:create` on your computer against the hosted database.
6. Check: `/api/health` answers `ok`; sign-in with two steps works; a photo uploads; a test inquiry arrives. Point an uptime monitor at `/api/health`.
7. Practise a restore into a second, empty database. Before inviting real customers, replace the fictional content and have the privacy page reviewed.

Preview deployments should use a separate database, never the production one. On a host other than Vercel, set `CLIENT_IP_HEADER` (see `.env.example`); the login and spam limits rely on it.

## Architecture

```
src/
  app/(site)/   Public pages
  app/admin/    Admin area
  app/api/      Login, photo uploads, health check
  components/   admin, catalog, favorites, forms, home, layout, motion, property, ui
  data/         Sample listings and editorial copy
  db/           Tables, migrations, sample data loader
  lib/          Code that also runs in the browser: filters, validation, formatting
  server/       Code that never reaches the browser: login, listings, inquiries, storage
  proxy.ts      404s, moved listings, and the shortcut to the login page
tests/          Vitest
e2e/            Playwright
scripts/        Setup, database, preview and checking tools
docs/           Specification, required assets, screenshots
```

- **Server Components by default.** Only interactive parts (header, catalog, gallery, favorites, forms, animation) ship JavaScript.
- **Every admin page and action checks the session itself.** A test fails if one forgets to. The redirect in `proxy.ts` is only a convenience.
- **Public pages are cached** and tagged `listings`. Saving a listing refreshes them all at once.
- **Listings have a version number,** so two people editing at once cannot overwrite each other.
- **Messages are saved before any email is sent,** so a mail failure never loses one.
- **The URL is the catalog's state.** The server renders filtered searches itself, so shared links never flash other homes. `src/lib/filters.ts` holds pure functions that parse, apply and serialize it.
- **Favorites** use `useSyncExternalStore`, so server and browser markup always match.
- **Visited pages stay mounted.** Cache Components keeps recent pages hidden in the document, so element ids must be unique per page instance.
- **Images** are resized by the Unsplash CDN through `src/lib/image-loader.ts`.

## Current limitations

- There is no payment or customer account, and all content is fictional.
- Inquiries are kept until an owner deletes them, unless `INQUIRY_KEEP_DAYS` is set. Vercel then runs the clean-up daily (`vercel.json`); another host needs to call `/api/cleanup`.
- A photo of a home taken off the site can stay in caches for up to an hour, for anyone who has its exact address.
- Vercel Blob and email have been built but not tried, because they need accounts.
- Favorites stay in one browser.
- Photographs need an internet connection and are placeholders; see [docs/ASSETS-NEEDED.md](docs/ASSETS-NEEDED.md).
- Browser tests run in Chromium-based browsers only, not Firefox or Safari.
