# EatWell Frontend

Next.js static-export app (`output: "export"`) for the unified EatWell platform.

## Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Stack

- Next.js App Router + static export
- Tailwind CSS + shadcn/ui
- TanStack Query + Zustand
- Auth: access JWT in memory, refresh cookie against FastAPI

## Build

```bash
npm run build
```

Static files land in `out/`.
