# Workspace

## Overview

DramaBox - A drama streaming website built with React + Vite frontend and Express backend, powered by SDrama API.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React + Vite + Tailwind CSS + wouter
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Video player**: HLS.js for .m3u8 streaming
- **Build**: esbuild (CJS bundle)

## Architecture

### Security Model
- SDrama API key is stored in PostgreSQL, encrypted with AES-256-GCM
- API key is NEVER exposed to the frontend/browser
- Backend acts as a proxy: frontend calls `/api/sdrama/*`, backend adds Bearer token and forwards to SDrama
- Video URLs from SDrama CDN are passed directly to frontend (bandwidth handled by SDrama, not our VPS)
- Admin panel protected by ADMIN_PASSWORD environment variable with session tokens stored in DB

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection (auto-provisioned by Replit)
- `ENCRYPTION_KEY` - 32-byte hex key for AES-256-GCM encryption of API keys
- `ADMIN_PASSWORD` - Password for admin panel access (REQUIRED - no default, server will error if unset)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (proxy + admin)
│   │   ├── src/routes/
│   │   │   ├── sdrama.ts   # SDrama API proxy routes
│   │   │   ├── admin.ts    # Admin panel routes (login, settings)
│   │   │   └── health.ts   # Health check
│   │   └── src/lib/
│   │       ├── crypto.ts   # AES-256-GCM encryption/decryption
│   │       └── sdrama.ts   # SDrama API client with key retrieval
│   └── web/                # React + Vite frontend
│       └── src/
│           ├── pages/
│           │   ├── home.tsx        # Hero + trending/popular/latest
│           │   ├── browse.tsx      # Browse with filters
│           │   ├── search.tsx      # Search dramas
│           │   ├── drama-detail.tsx # Drama details + episodes
│           │   ├── watch.tsx       # Video player with HLS.js
│           │   └── admin.tsx       # Admin panel (API key mgmt)
│           ├── components/
│           │   ├── layout.tsx      # Main layout with nav
│           │   ├── drama-card.tsx  # Drama card component
│           │   └── ui-elements.tsx # Shared UI components
│           └── hooks/
│               └── use-player.ts  # HLS.js video player hook
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas
│   └── db/                 # Drizzle ORM schema
│       └── src/schema/
│           ├── settings.ts       # API key storage (encrypted)
│           └── admin-sessions.ts # Admin session tokens
└── package.json
```

## SDrama API Integration

Base URL: `https://api-short.stor.co.id`
Auth: Bearer token in Authorization header

### Endpoints proxied at `/api/sdrama/*`:
- `GET /api/sdrama/dramas` - List dramas (paginated, filterable)
- `GET /api/sdrama/dramas/popular` - Popular dramas
- `GET /api/sdrama/dramas/trending` - Trending dramas
- `GET /api/sdrama/dramas/alphabet` - Browse A-Z
- `GET /api/sdrama/dramas/:id` - Drama detail
- `GET /api/sdrama/dramas/:id/episodes` - Episode list
- `GET /api/sdrama/search` - Search dramas
- `GET /api/sdrama/providers` - Available providers
- `GET /api/sdrama/tags` - Available tags/genres

### Admin endpoints at `/api/admin/*`:
- `POST /api/admin/login` - Admin login
- `POST /api/admin/logout` - Admin logout
- `GET /api/admin/session` - Check session
- `GET /api/admin/settings` - Get legacy single API key status
- `PUT /api/admin/settings` - Update legacy single API key
- `GET /api/admin/api-keys` - List all API keys (with usage stats)
- `POST /api/admin/api-keys` - Add a new API key
- `PATCH /api/admin/api-keys/:id` - Update key (name, key value, active status)
- `DELETE /api/admin/api-keys/:id` - Delete a key

### Multi-Key Rotation System
- API keys stored in `api_keys` table (encrypted AES-256-GCM)
- Rotation strategy: pick active key with lowest daily usage count
- Per-minute limit: 60 req/min per key
- Daily limit: 86,400 req/day per key
- Daily counters reset automatically at midnight UTC
- Frontend admin panel shows usage bars and key management UI

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
