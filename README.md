# WORKLY

**Where talent meets opportunity.**

WORKLY is a global professional ecosystem combining job discovery, professional networking, employer tools, and Gemini-powered career intelligence.

## Project status

The initial application foundation is being built for the Gemini New Year Virtual Hackathon. Features will be implemented incrementally and documented as they become functional.

## Stack

- Next.js App Router
- React and TypeScript
- Tailwind CSS
- Cloudflare Workers with the OpenNext adapter
- PostgreSQL with Drizzle ORM (planned)
- Google Gemini API (planned)

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment variables

Copy `.env.example` to `.env.local` and provide values as integrations are added. Never commit secrets.

## Product principles

- Global by design: countries, currencies, time zones, and remote-work eligibility.
- Accessible, responsive interfaces.
- Light, dark, and system theme support.
- Human-led hiring decisions.
- Secure server-side integrations and evidence-based AI assistance.

## Cloudflare deployment

WORKLY is configured for Cloudflare Workers using the OpenNext adapter.

```bash
npm install
npm run cf:build
npm run cf:preview
```

To deploy from an authenticated environment:

```bash
npm run cf:deploy
```

The Cloudflare Worker is named `workly`. Generated build output and local secrets are excluded from Git.
