# Student Expense Tracker

Track student spending with categories, a dashboard, and budget presets.

**Live app:** [student-expense-tracker-jade.vercel.app](https://student-expense-tracker-jade.vercel.app)

---

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React + Vite (TypeScript), hosted on **Vercel** |
| Backend | **Supabase** Auth + Postgres + Row Level Security |
| Optional | Spring Boot API under `backend/` (local / reference only) |

---

## Demo login

Use **Sign in** (do not create a new account for the demo):

| Field | Value |
| --- | --- |
| Email | `bophelo.expense.demo@gmail.com` |
| Password | `TestPass123!` |

Sample expense data will be loaded in **2027**. Until then the demo account may be empty after first login.

---

## Features

- Email/password auth (Supabase)
- Categories with Needs / Wants / Savings / Debt buckets
- Expenses CRUD
- Dashboard summary, charts, and budget planner
- Responsive layout for phone, tablet, and desktop

---

## Local setup

1. Create a [Supabase](https://supabase.com) project  
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor  
3. Auth → Sign In / Providers → Email → turn **Confirm email** OFF (for local testing)  
4. Configure env:

```bash
cd frontend
cp .env.example .env.local
```

```bash
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your_publishable_or_anon_key
```

5. Run:

```bash
npm install
npm run dev
```

---

## Deploy (Vercel)

1. Root directory: `frontend`  
2. Environment variables (Production):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`  
3. Redeploy after changing env vars (Vite bakes them in at build time)

---

## Project layout

```text
frontend/     React app (production UI)
supabase/     Database schema + RLS
backend/      Optional Spring Boot reference API
```

---

## Author

**Bophelo-Botle Makuzeni**

- Portfolio: [bophelobotle.netlify.app](https://bophelobotle.netlify.app/)
- LinkedIn: [linkedin.com/in/bophelo-botle-makuzeni-787029366](https://www.linkedin.com/in/bophelo-botle-makuzeni-787029366/)
- GitHub: [github.com/BopheloBotle](https://github.com/BopheloBotle)
