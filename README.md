# Campus Notification System — Technical Assessment

A monorepo containing a logging middleware, system design document, priority algorithm, and a Next.js notification dashboard.

## Repository Structure

```
/
├── logging_middleware/       # Task 1 & 3 — TypeScript logger + priority algorithm
│   ├── logger.ts             # Reusable Log() function with strict types/enums
│   ├── stage6.ts             # Priority-sorted notification fetcher (top 10)
│   ├── .env.example          # Environment variable template
│   ├── package.json
│   └── tsconfig.json
│
├── notification_app_fe/      # Task 4 — Next.js 16 + MUI v6 dashboard
│   ├── app/
│   │   ├── layout.tsx        # Root layout with ThemeRegistry + SEO metadata
│   │   └── page.tsx          # Dashboard page (Sidebar + MainPanel)
│   ├── components/
│   │   ├── Sidebar.tsx       # Navigation with per-type unread counts
│   │   ├── MainPanel.tsx     # Notification list, filters, pagination
│   │   ├── NotificationCard.tsx  # Individual card with read/unread states
│   │   └── ThemeRegistry.tsx # MUI dark-mode theme provider
│   ├── lib/
│   │   ├── logger.ts         # Frontend-compatible Log() wrapper
│   │   ├── api.ts            # fetchNotifications() with limit/page/type params
│   │   └── theme.ts          # Custom MUI dark theme (violet/teal palette)
│   └── .env.example          # Environment variable template
│
└── notification_system_design.md  # Task 2 — 5-stage architectural design
```

## Task 1: Logging Middleware

### Setup

```bash
cd logging_middleware
npm install
cp .env.example .env        # Add your BEARER_TOKEN
```

### Usage

```typescript
import { Log, Stack, Level, FrontendPackage } from "./logger";

await Log(
  Stack.Backend,     // "backend" | "frontend"
  Level.Info,        // "debug" | "info" | "warn" | "error" | "fatal"
  FrontendPackage.Api, // "api" | "component" | "hook" | "page" | "state"
  "My log message"
);
```

Posts to: `http://4.224.186.213/evaluation-service/logs`

### Run Stage 6 (Priority Algorithm)

```bash
npm run stage6
```

Fetches notifications, sorts by **Placement > Result > Event** (then newest first), prints top 10.

---

## Task 2: System Design

See [`notification_system_design.md`](./notification_system_design.md) for:

- **Stage 1**: REST API contracts + Server-Sent Events (SSE)
- **Stage 2**: PostgreSQL schema + sharding / archiving strategy
- **Stage 3**: Query analysis + composite index optimisation
- **Stage 4**: Redis cache-aside layer + stale data tradeoffs
- **Stage 5**: RabbitMQ message broker for decoupled "Notify All"

---

## Task 4: Frontend Dashboard

### Setup

```bash
cd notification_app_fe
npm install
cp .env.example .env.local  # Add your NEXT_PUBLIC_BEARER_TOKEN
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Features

- Dark-mode MUI dashboard (violet/teal palette)
- Sidebar with per-type unread badge counts (Placement, Result, Event)
- Filter by read/unread status, per-page selector, pagination
- Optimistic mark-as-read with visual state (pulsing dot = unread)
- `Log()` called in `useEffect` on every page view and API error
- Mock data fallback when the remote API is unavailable

### Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_BEARER_TOKEN` | JWT Bearer token for the evaluation service |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL for the notifications API |
| `NEXT_PUBLIC_LOG_ENDPOINT` | URL for the logging endpoint |
