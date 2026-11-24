# Rocks for a Reason

A volunteer opportunity and service-hours platform for Westfield High School.

Built by Vahishrit Kale.

## Features

- Student registration, login, logout, and password recovery
- Protected student dashboard
- Volunteer opportunity search and filtering
- Hour submission and review status
- Approved and school-hour totals
- Administrative opportunity management and hour review
- CSV export for approved hour records
- Contact form

## Stack

- React 18
- TypeScript
- Vite
- React Router
- Tailwind CSS
- Radix UI and shadcn/ui components
- Supabase authentication and database

## Prerequisites

- Node.js 18 or newer
- npm
- Access to the configured Supabase project

## Setup

```sh
npm install
cp .env.example .env
npm run dev
```

Set the `.env` values for the intended Supabase project:

```text
VITE_SUPABASE_PROJECT_ID=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_URL=
```

The application currently contains the existing project values in `src/integrations/supabase/client.ts`.

## Commands

```sh
npm run dev
npm run build
npm run lint
npm run preview
```

The Vite development server uses port `8080`.
