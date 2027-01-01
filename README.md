# WORKLY

**Where talent meets opportunity.**

WORKLY is a global job marketplace and professional networking platform built to help people discover opportunities, connect with professionals, and manage their careers.

**Live app:** https://workly.rulemoni8.workers.dev/  
**Repository:** https://github.com/Neptune-Git-Bro/Workly

## What WORKLY offers

### Job discovery
- Browse published job opportunities.
- Search by role, company, skills, and location.
- Filter by workplace and employment type.
- Use natural-language AI search to turn a prompt into job filters.

### For job seekers
- Create a professional profile.
- Save jobs and keep them saved across sessions.
- Apply to opportunities and track application statuses.
- View recommended jobs based on profile information.
- Connect with other professionals through the community feed.

### For employers
- Publish and manage job listings.
- Review applications and applicant details.
- Update application statuses.
- Close or reopen vacancies.

### Career assistant
WORKLY includes a Gemini-powered assistant for career guidance, writing, learning, research, and development questions. It can also work with supported text and document attachments and provide web-grounded answers when search is enabled.

AI features are designed to assist users. Hiring decisions remain with people.

## Technology

- Next.js 16 and React
- TypeScript
- Tailwind CSS
- Neon PostgreSQL and Neon Auth
- Google Gemini API
- Cloudflare Workers
- OpenNext for Cloudflare

## Running locally

1. Clone the repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Configure the required environment variables in `.env.local`. Keep credentials private and never commit secrets.
4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000.

## Cloudflare

WORKLY is deployed on Cloudflare Workers using OpenNext.

Useful commands:

```bash
npm run cf:build
npm run cf:preview
npm run cf:deploy
```

Deployment requires the appropriate Cloudflare configuration and credentials.

## Project principles

- Make opportunities easier to discover.
- Support both job seekers and employers.
- Make professional networking part of the job-search experience.
- Keep interfaces responsive and accessible.
- Protect user data and keep API credentials on the server.
- Use AI to support people, not replace human judgement.

## Hackathon project

WORKLY is being developed for the **Gemini New Year Virtual Hackathon**. Gemini powers natural-language job search and the career assistant.

## Contributing

Issues and constructive feedback are welcome. If you would like to contribute, open an issue to discuss the change before submitting a pull request.
