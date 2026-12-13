<div align="center">

# ESTORA

**Full-Stack Real Estate Platform**

A luxury property website with a public catalog and a private admin panel,<br>
built with Next.js, TypeScript and PostgreSQL.

<img src="docs/portfolio/homepage.webp" alt="ESTORA homepage: a modern house at dusk behind the headline Homes of rare architecture and quiet distinction" width="100%">

**[Live site: estora-tau.vercel.app](https://estora-tau.vercel.app)**

[Preview](#portfolio-preview) · [Features](#key-features) · [Architecture](#architecture) · [My role](#my-role) · [Run it locally](#local-installation)

</div>

> [!NOTE]
> **ESTORA is a portfolio project, not a real company.** Every listing, price, address, testimonial and contact detail is invented. The photographs are stock images from Unsplash.

## Overview

ESTORA shows what a complete real estate website needs, from the first page a buyer sees to the tools a small team uses behind it.

- **Visitors** browse 26 fictional homes, search and filter them, save favorites and send inquiries.
- **The team** signs in to a private admin panel to manage homes, photos and messages.

It is one application: the website, admin panel, server code and database access live together in a single Next.js project.

## Portfolio preview

<div align="center">

<img src="docs/portfolio/01-overview.webp" alt="Board 1: ESTORA overview with the homepage, a phone view and the technology list" width="100%">

**1. Overview**

<br>

<img src="docs/portfolio/02-public-website.webp" alt="Board 2: the homepage, property catalog, property page, and search with filters" width="100%">

**2. Public website:** homepage, catalog, property page and search

<br>

<img src="docs/portfolio/03-responsive.webp" alt="Board 3: ESTORA on desktop, tablet and mobile screens" width="100%">

**3. Responsive experience:** desktop, tablet and mobile

<br>

<img src="docs/portfolio/04-admin.webp" alt="Board 4: admin dashboard, activity log, property list, photo manager and inquiry inbox" width="100%">

**4. Admin dashboard:** real screens, shown with sample data

<br>

<img src="docs/portfolio/05-features.webp" alt="Board 5: eight full-stack features beside the two-factor login screen" width="100%">

**5. Full-Stack features**

</div>

## Key features

### Public website

| Feature | What it does |
| --- | --- |
| **Property catalog** | Shows published homes as photo cards, 12 to a page |
| **Search and filters** | Finds homes by name, place or feature; filters by buy or rent, type, price, bedrooms, bathrooms, area and waterfront |
| **Sorting and sharing** | Sorts by newest or price; every search lives in the URL, so it can be bookmarked or shared |
| **Property pages** | Photo gallery with a full-screen viewer, key facts, similar homes and an inquiry form |
| **Favorites** | Saves homes in the browser, with no account needed |
| **Contact and inquiry forms** | Checks messages, blocks spam and saves them to the database |

### Admin panel

| Feature | What it does |
| --- | --- |
| **Dashboard** | Shows new inquiries, listing totals and recent activity |
| **Property management** | Create, edit, preview, publish, archive and delete homes |
| **Photo management** | Upload, describe, reorder and remove photos |
| **Inquiry inbox** | Search messages, set a status, assign them and add team notes |
| **Roles** | Owners control everything; editors cannot delete properties or inquiries, or manage the team |
| **Two-factor login** | Every admin must use an authenticator app, with backup codes |
| **Activity log** | Records sign-ins and changes |

## Technology stack

| Area | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion, Lucide icons |
| **Forms** | React Hook Form, Zod |
| **Backend** | Next.js Server Actions and Route Handlers, sharp for photos |
| **Database** | PostgreSQL, Drizzle ORM; PGlite for the local preview and tests |
| **Authentication** | Better Auth, with two-factor login |
| **Testing** | Vitest, Testing Library, Playwright, axe |
| **Tooling** | ESLint, Docker Compose, GitHub Actions |

## Architecture

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#F7F5F0", "primaryTextColor": "#20211F", "primaryBorderColor": "#A58B68", "lineColor": "#A58B68", "clusterBkg": "#EBE8E1", "clusterBorder": "#D8D4CC", "titleColor": "#20211F", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart TB
    visitor(["Visitor"])
    team(["Owner or editor"])

    subgraph app["Next.js application"]
        pages["Public pages<br/>catalog, property pages"]
        forms["Contact and inquiry forms"]
        admin["Admin panel<br/>/admin"]
        guard{"Session, 2FA<br/>and role check"}
        auth["Better Auth"]
        logic["Server code<br/>validation and business rules"]
        photos["Photo processing<br/>sharp"]
        orm["Drizzle ORM"]
    end

    db[("PostgreSQL")]
    files[("Photo storage")]

    visitor --> pages
    visitor --> forms
    team --> admin
    admin --> guard
    guard <--> auth
    guard --> logic
    forms -->|"rate limited"| logic
    logic --> photos
    logic --> orm
    pages -->|"cached"| orm
    auth --> orm
    photos --> files
    orm --> db
```

**How it works**

1. **Frontend.** Pages are rendered on the server. Only interactive parts, such as the filters, gallery and forms, send JavaScript to the browser.
2. **Public data.** Pages read published homes from the database and cache them. Saving a home in the admin panel refreshes those pages.
3. **Admin access.** Each admin page and action checks the session, two-factor setup and role on the server. Hiding a button is never the only protection.
4. **Data safety.** Each listing has a version number, so two people cannot overwrite each other's edits. Changes and their activity records are saved together.

<details>
<summary><strong>Project structure</strong></summary>

```text
src/
  app/(site)/    Public pages
  app/admin/     Admin panel
  app/api/       Login, photo uploads, health check and clean-up
  components/    User interface
  data/          Sample listings and text
  db/            Database tables, migrations and sample data loader
  lib/           Shared code: filters, validation, formatting
  server/        Server-only code: access, listings, inquiries, photos
  proxy.ts       Redirects and 404 pages
tests/           Unit, component and server tests
e2e/             Browser tests
scripts/         Setup, database and preview tools
docs/            Portfolio images and notes
```

</details>

## Security and testing

### Security measures

- **Accounts:** no public sign-up, required two-factor login and hashed passwords. Two-factor secrets and backup codes are encrypted.
- **Abuse protection:** limited login attempts, limited form messages and a hidden spam trap.
- **Uploads:** every photo is checked and re-encoded, which removes hidden data such as its location. Photos of unpublished homes stay private.
- **Validation:** forms are checked again on the server, and the database rejects invalid records.
- **Browser protection:** Content Security Policy, HSTS and other security headers.
- **Secrets:** kept out of Git in `.env.local`.

### Automated tests

| Test | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Code tests: unit, component and server | **222** | 0 | 0 |
| Browser tests in Microsoft Edge | **59** | 0 | 0 |
| Browser tests in Google Chrome | **59** | 0 | 0 |

*Last run on a local Windows computer on December 11, 2026. The 59 browser tests are the same in both browsers.*

ESLint, TypeScript and the production build also pass. Browser tests include automated accessibility checks with axe.

### Real-world testing

Automated tests are not the same as real use. ESTORA has **not** been tested with real customers, heavy traffic, a range of physical devices or an independent security audit. Firefox and Safari have not been verified either.

## My role

I directed this project from idea to final check. **I did not write every line of code myself:** an AI assistant wrote most of it under my direction.

| Area | My contribution |
| --- | --- |
| **Project direction and requirements** | Set the goal, scope and rules, such as using only fictional data and protecting admin accounts |
| **Feature planning and prioritization** | Decided what to build, what to fix first and what to leave for later |
| **Design and UX decisions** | Guided the premium visual style and the portfolio presentation |
| **Development guidance and implementation with AI assistance** | Gave detailed instructions and approved important changes |
| **Testing, debugging and verification** | Requested repeated audits, reviewed the results and chose which problems to fix |
| **Final quality control** | Decided when the project was ready to present |

## Local installation

### Requirements

- [Node.js](https://nodejs.org/) 22 or newer
- [Git](https://git-scm.com/)
- An internet connection, for packages, fonts and photos
- An authenticator app, only for the admin panel

### Quick start

No separate database or environment file is needed. The preview includes a small built-in database.

```bash
git clone https://github.com/Ars-programming/estora.git
cd estora
npm install
npm run preview
```

Open <http://localhost:3000>. Press `Ctrl+C` in the terminal to stop.

Changes are kept on your computer in `.data/preview`. This folder is private, so never share it.

### Open the admin panel

While the preview is running, create your login in a second terminal:

```bash
npm run preview:admin
```

Then sign in at <http://localhost:3000/admin> and follow the two-factor setup.

<details>
<summary><strong>Development setup with PostgreSQL</strong></summary>

<br>

This needs [Docker Desktop](https://www.docker.com/products/docker-desktop/). Stop the preview first, because both use port 3000.

```bash
npm run setup         # creates .env.local with random passwords
npm run db:up         # starts PostgreSQL
npm run db:migrate    # creates the tables
npm run db:seed       # adds the 26 sample homes
npm run admin:create  # creates your admin login
npm run dev           # starts the site
```

Next time, run only `npm run db:up` and `npm run dev`.

</details>

<details>
<summary><strong>Environment variables</strong></summary>

<br>

`npm run setup` creates `.env.local` for you. Never commit or share that file.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Address of the PostgreSQL database |
| `POSTGRES_PASSWORD` | Password of the local Docker database |
| `BETTER_AUTH_SECRET` | Protects admin logins |
| `BETTER_AUTH_URL` | Address of the site |
| `STORAGE_DRIVER` | Where uploaded photos are kept |

[`.env.example`](.env.example) explains these and the optional ones.

</details>

<details>
<summary><strong>Useful commands</strong></summary>

<br>

| Command | What it does |
| --- | --- |
| `npm test` | Runs the code tests |
| `npm run test:e2e` | Builds the site and runs the browser tests, in Microsoft Edge by default |
| `npm run lint` | Checks code quality |
| `npm run typecheck` | Checks TypeScript |
| `npm run verify` | Runs all of the checks above |
| `npm run build` | Makes a production build; needs the PostgreSQL setup |
| `npm run db:generate` | Writes a migration after a database change |
| `npm run db:backup` | Backs up the PostgreSQL database; needs the PostgreSQL tools |
| `npm run db:restore -- <file>` | Restores a backup into an empty database |
| `npm run admin:reset` | Resets a forgotten admin password and two-factor login |

To run the browser tests in Google Chrome, set `PW_CHANNEL=chrome`.

</details>

## Project status and limitations

**Status:** complete, and live at <https://estora-tau.vercel.app> on Vercel, with a Neon PostgreSQL database and Vercel Blob for uploaded photos. The admin panel is private.

- **Fictional content.** No home is for sale or rent, and some galleries combine photos of different houses.
- **Small catalog.** All 26 homes are filtered in the browser, which would not suit thousands of listings.
- **Short searches are broad.** For example, "spa" also finds "parking spaces".
- **Mobile speed.** Property pages took about three seconds to show their main content on a simulated slow phone.
- **Not included.** There are no maps, payments or customer accounts.
- **Not tried yet.** Cloud photo storage and email alerts are built but have not been used with real services.

---

<div align="center">

Project direction, requirements and testing by Arsen. Developed with AI assistance.

</div>
