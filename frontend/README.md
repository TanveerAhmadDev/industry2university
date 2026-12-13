# Tandem frontend

Next.js 14 (App Router) + Tailwind CSS + TypeScript. Talks to the Express API in `../backend`.

## Run
```bash
npm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm run dev                        # http://localhost:3000
```
The backend must be running, and its `CLIENT_ORIGIN` must be `http://localhost:3000`.

## Structure
```
src/
  app/                       routes (landing, login, register, dashboard/*)
  components/
    ui.tsx                   buttons, inputs, status, milestone-segmented progress, panels
    shell.tsx                role-based sidebar + mobile drawer
    project/                 panels used on the project page, chosen by role and status
  lib/                       api client, auth context, hooks, types, formatters
```

## Who sees what on a project page
| Role | Open | Awarded / delivery |
|---|---|---|
| Company (owner) | University applications: award, request changes, decline | Team, milestones, accept final work |
| University admin | Student interest, shortlist, apply | Assign students, milestones |
| Student | Show interest | Milestones (if assigned) |

Design tokens live in `tailwind.config.ts`.
