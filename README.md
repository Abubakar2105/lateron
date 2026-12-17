# Lateron: AI Design Agent

Lateron turns a text prompt into a high-fidelity interface. It generates HTML and Tailwind designs for web pages, dashboards and mobile app screens, shows them as frames on a canvas, and lets you refine them with follow-up prompts and export them as code or PNG.

## Features

- **Prompt to UI**: describe an interface and the model returns a complete screen as Tailwind HTML, placed in a frame on the project canvas. The model picks a web (1440x900) or mobile (390x844) viewport from the brief.
- **Refine by editing**: select an existing frame and send a follow-up prompt; the current design is passed back to the model so it keeps what works and applies the changes.
- **Streaming generation** with progress updates, the ability to stop a running generation, and automatic credit refunds when a generation fails or is stopped.
- **Canvas workspace** with zoom controls, a chat panel with the project's message history, an HTML code preview, and export of a frame as HTML source or a PNG image.
- **Projects**: create, rename and delete projects from the dashboard.
- **Accounts** with Clerk sign-in and sign-up.
- **Credits and plans** with Polar: Pro and Ultimate subscriptions grant credits each billing period, generation and edit costs are deducted from the balance and recorded as transactions, and the Polar webhook keeps plans in sync.
- **Usage page** with a usage chart, plus settings and upgrade pages.
- SEO and AI-discovery routes: sitemap, robots, `llms.txt`, markdown versions of pages, and "alternatives" comparison pages.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) with React and TypeScript
- Tailwind CSS, shadcn/ui and Radix UI
- Anthropic SDK for streaming design generation
- Prisma with MongoDB
- Clerk for authentication
- Polar for subscriptions
- TanStack Query, Recharts, html-to-image

## Project structure

```text
app/(auth)/          Sign-in, sign-up and SSO callback pages
app/(routes)/        Landing, dashboard, projects, settings, upgrade, alternatives, project canvas
app/api/             API routes: generate, project, messages, user, usage, checkout, portal, Polar webhook
features/canvas/     Canvas UI, chat panel, frames, generation hook, download helpers
features/credits/    Credit balance hooks and credit rules
features/project/    Project list, cards, create and delete dialogs
lib/                 Design prompt, Prisma client, environment validation, site content
prisma/              Prisma schema (User, Project, Frame, Message, Transaction, ProcessedWebhook)
```

## Getting started

### Prerequisites

- Node.js and npm
- A MongoDB database
- A Clerk application
- An Anthropic-compatible API key
- A Polar organization (for billing)

### Install

```bash
npm install
```

### Environment variables

Create a `.env` file in the project root with:

```text
DATABASE_URL=
ANTHROPIC_API_KEY=
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
POLAR_ACCESS_TOKEN=
POLAR_PRODUCT_PRO=
POLAR_PRODUCT_ULTIMATE=
POLAR_WEBHOOK_SECRET=
POLAR_SERVER=
POLAR_SUCCESS_URL=
NEXT_PUBLIC_SITE_URL=
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate the Prisma client and build for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run backfill:operation-count` | Backfill the operation count on existing projects |
