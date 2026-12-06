# Rocks for a Reason

A volunteer opportunity and service-hours platform for Westfield High School.

Built by Vahishrit Kale.

## Features

- Student registration, login, logout, and password recovery
- Protected student dashboard
- Volunteer opportunity search and filtering
- Hour submission and review status
- Club selection for hour submissions with independent club-admin decisions
- Per-club approved-hour totals and assigned club-admin review
- Club-scoped admin dashboard with pending review, approved history, student summaries, on-behalf submissions, and CSV export
- Shared volunteer opportunities that any assigned club admin can manage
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

Apply the SQL migrations in `supabase/migrations` to the Supabase project in
order before testing database-backed features. The club-routed review workflow
uses `20261207100000_club_routed_hour_workflow.sql`, followed by
`20261207130000_club_only_admin_access.sql` for club-only access and routing, and
`20261207150000_restore_club_admin_tools.sql` for the club-scoped admin tabs and
shared opportunity management. The one-time
`20261207160000_backfill_unrouted_hours_to_nhs.sql` migration associates legacy
hours that have no club approvals with the National Honor Society club while
preserving their existing pending, approved, or rejected status.

There are no global admins or in-app admin-assignment page. After applying the
club workflow migration, assign reviewers directly in the Supabase SQL Editor.
For example, replace the email and club name with the intended account and club:

```sql
INSERT INTO public.club_admins (user_id, club_id)
SELECT u.id, c.id
FROM public.users AS u
JOIN public.clubs AS c ON c.name = 'NHS'
WHERE u.email = 'reviewer@wws.k12.in.us'
ON CONFLICT (user_id, club_id) DO NOTHING;
```

Admins must sign in again after an assignment is added or removed. Each submitted
hour must be routed to at least one club, and assigned admins can review only the
clubs listed for their account in `public.club_admins`. Students can route older
pending submissions from the dashboard to clubs they have joined.

The Admin Dashboard keeps hour reviews, approved-hour history, student summaries,
on-behalf submissions, and exports limited to the signed-in admin's assigned
clubs. On-behalf submissions are auto-approved only for the selected assigned
club and require the student to be a member of that club. Opportunities are
shared across the app; any assigned club admin can create or delete them,
regardless of which club they administer.

## Supabase Auth email delivery

The app requests a signup confirmation email and lets users request it again from
the login or registration form. Actual delivery depends on the Supabase project's
Auth email settings. Configure a verified sender and SMTP provider in the
Supabase Dashboard, keep email confirmation enabled, and add the deployed site
URL (and local development URL) to the Auth redirect URL allowlist. Check the
Auth email logs and provider rate limits when a message is not delivered; the
client cannot configure SMTP credentials or guarantee inbox delivery.

## Commands

```sh
npm run dev
npm run build
npm run lint
npm run preview
```

The Vite development server uses port `8080`.
