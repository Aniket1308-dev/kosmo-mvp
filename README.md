# KOSMO MVP

**Knowledge Orchestration & Student Management Outline** — *Quiet Intelligence for K-10 schools* (by Shore Global).

A Next.js 14 + Supabase MVP implementing three role-based portals on top of the seeded KOSMO schema:

- **Student Portal (`/student`)**
  - `/student` — Overview (overall attendance, subjects below 75%, pending assignments, fees due)
  - `/student/outline` — **KOSMO ID / Success Outline** (permanent record, guardian sync, exam growth trends, internships/activities, fee ledger)
- **Teacher Resource Hub (`/teacher`)**
  - `/teacher` — Overview (assigned subjects, workload vs. capacity, pending reviews, `< 75%` attendance watchlist)
  - `/teacher/attendance` — Daily roll call with save/update per subject & date
  - `/teacher/assignments` — Create assignments, inspect student submissions, and save grades
- **Principal / HOD Command Centre (`/hod`)**
  - `/hod` — 30-second morning briefing (total strength, attendance trend, fees collected vs. outstanding, critical alerts, academic heatmap, records compliance bar)
  - `/hod/students` — Full student directory with KOSMO ID, attendance, average score, fees status, and guardian contact
  - `/hod/teachers` — Faculty directory with assigned classes, workload vs. capacity, and pending review counts

## Getting Started

1. Configure `.env.local` with your Supabase project credentials:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (only needed for seed/admin scripts)
2. Verify connection and seed demo data:
   ```bash
   node --env-file=.env.local scripts/check-admin.mjs
   node --env-file=.env.local scripts/seed.mjs
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) (redirects to `/login`).

## Demo Accounts

After running `scripts/seed.mjs`, sign in with password `Kosmo@2026`:

| Role | Email | Landing Route |
| :--- | :--- | :--- |
| Student | `student@kosmo.demo` | `/student` |
| Teacher | `teacher@kosmo.demo` | `/teacher` |
| Principal / HOD | `hod@kosmo.demo` | `/hod` |
