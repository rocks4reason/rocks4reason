# Rocks for a Reason

Rocks for a Reason is a community-service platform for Westfield High School
students, including National Honor Society members. It helps students find
volunteer opportunities, record their service hours, and follow the review
process.

## What the website is for

The app brings service opportunities and service-hour tracking together in one
place. Students can keep a record of their work, while club administrators can
review hours submitted for the clubs they oversee.

## How to use it

### Students

- Create an account and sign in.
- Join a club with its passcode.
- Browse opportunities and follow their signup links when available.
- Submit service hours and route them to clubs they have joined.
- Check submission status and view approved hours from the dashboard.

### Administrators

- General admins and club admins can open the Admin workspace.
- Club-specific hour review, history, student summaries, submissions, and
  exports are available only for clubs assigned to that administrator.
- Admins can add and remove shared volunteer opportunities from the
  Opportunities page.

## Built with

- React and TypeScript
- Vite
- React Router
- Tailwind CSS
- Radix UI and shadcn/ui
- Supabase authentication and database

## Project structure

- `src/pages` — application pages and route-level views
- `src/components` — shared interface components and admin tools
- `src/context` — authentication and application context
- `src/integrations/supabase` — Supabase client and generated database types
- `supabase/migrations` — database schema, policies, and server-side functions

The interface is built with React components, and Supabase handles
authentication, data storage, and database-enforced permissions.
