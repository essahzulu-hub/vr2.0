# Visualr Admin Dashboard

A small web dashboard to review student ID applications from the mobile app.
Admins can sign in, see each student's photo and details, then approve or send the application back with corrections.

Built with React + Vite and Supabase. It reads and updates the same `profiles`, `id_applications` and `student-id-photos` data as the mobile app.

## 1. Set up Supabase

1. Run `admin/supabase/admin-policies.sql` in the Supabase SQL editor. This lets admin accounts read all applications and ID photos, and update applications.
2. Create an admin login: Supabase Dashboard → Authentication → Users → **Add user**. Use an email and password.
3. Give that user the admin role. Copy the user's UUID and run this in the SQL editor:

   ```sql
   update public.profiles set role = 'admin' where id = '<user-uuid>';
   ```

   If the user has no profile row yet, create one:

   ```sql
   insert into public.profiles (id, full_name, role)
   values ('<user-uuid>', 'School Admin', 'admin');
   ```

## 2. Run locally (optional)

```bash
cd admin
cp .env.example .env.local
# Fill in your Supabase URL and publishable key in .env.local
npm install
npm run dev
```

## 3. Deploy on Vercel

1. Push this project to GitHub (or use the Vercel CLI).
2. In Vercel, **Add New → Project** and import the repo.
3. Set **Root Directory** to `admin`.
4. Framework preset: **Vite** (detected automatically).
5. Add these Environment Variables:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Your Supabase project URL |
   | `VITE_SUPABASE_ANON_KEY` | Your Supabase publishable (anon) key |

6. Click **Deploy**.

Vercel runs `npm run build` and serves `admin/dist`.

## What the dashboard does

- **Sign in** with an admin email and password. Non-admin accounts are rejected.
- **Stats cards** show counts for all students, pending review, approved and needs changes. Click a card to filter.
- **Search** by name, student number or application number.
- **Approve**: sets status to `approved`, sets `reviewed_at`, and creates a new `qr_value` for the student ID QR code.
- **Reject / Request changes**: sets status to `rejected`, saves the correction text in `corrections`, and sets `reviewed_at`. The student sees this text and can resubmit.
- The list shows the newest application for each student, which matches what the student app shows after a resubmit.
- The list updates live when new applications arrive.

## Files

- `src/App.jsx` — login, list, and approve/reject actions.
- `src/styles.css` — page styles.
- `supabase/admin-policies.sql` — Supabase row-level security rules for admins.
- `.env.example` — environment variable names.
- `vercel.json` — Vercel build settings.
