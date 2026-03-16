# HireWise — AI Job Description Writer

HireWise helps small business owners craft polished, professional job descriptions in seconds using Claude AI. Enter the role, industry, responsibilities, and tone — HireWise generates a complete JD and lets you post it directly to LinkedIn.

## Stack

- **Monorepo:** pnpm workspaces
- **Frontend:** React 18 + React Router v6 + Vite + Tailwind CSS + TypeScript
- **Backend:** Hono + Cloudflare Workers + Drizzle ORM + D1 + TypeScript
- **AI:** Anthropic Claude (`@anthropic-ai/sdk`)
- **LinkedIn:** OAuth 2.0 (3-legged) + UGC Posts API

## Project Structure

```
hirewise/
├── apps/
│   ├── api/          # Hono API on Cloudflare Workers
│   └── web/          # React frontend
└── packages/
    └── types/        # Shared TypeScript types
```

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy and fill in the API secrets:

```bash
cp apps/api/.dev.vars.example apps/api/.dev.vars
# edit apps/api/.dev.vars with your keys
```

Copy the web env:

```bash
cp apps/web/.env.example apps/web/.env
```

### 3. Create the D1 database

```bash
wrangler d1 create hirewise-db
# Copy the database_id into apps/api/wrangler.jsonc
```

### 4. Run migrations

```bash
cd apps/api && pnpm db:generate && pnpm db:migrate
```

### 5. Start dev servers

```bash
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:8787

## LinkedIn Setup

1. Create a LinkedIn app at https://www.linkedin.com/developers/apps
2. Add OAuth 2.0 scopes: `openid`, `profile`, `email`, `w_member_social`
3. Set redirect URL to `http://localhost:8787/auth/linkedin/callback`
4. Copy Client ID and Secret into `apps/api/.dev.vars`

## Deployment

```bash
# Deploy API
cd apps/api && pnpm run build && wrangler deploy

# Deploy Web (e.g. Cloudflare Pages)
cd apps/web && pnpm build
```
