# CampusVoice

**Centralized Student Grievance Tracking, Anonymous Reporting, and Campus Feedback Platform.**

CampusVoice is a production-ready React + TypeScript + Vite web application backed by **Supabase** (PostgreSQL, Auth, Row Level Security, and Storage). Designed with a clean Swiss editorial interface in both Light and Dark modes, it enables students and faculty/staff to report campus issues—with optional identity protection—while giving department coordinators and college administrators a structured triage, resolution, and analytics workspace.

---

## Key Features

- **Database-Enforced Anonymous Reporting:**
  - Users can toggle **Submit Anonymously** on any grievance.
  - Authorship is stored privately in `public.complaint_authors` (readable only by the submitting user via RLS), while `public.complaints_masked` masks `user_id`, `submitter_name`, and `submitter_email` at the database level so coordinators and admins never see submitter identities in the UI or network payloads.
- **7-Stage Grievance Lifecycle & Immutable Audit Log:**
  - Tracks tickets through `Submitted` → `In Review` → `Assigned` → `In Progress` → `Resolved` → `Closed` / `Reopened`.
  - Automatically generates sequential readable Ticket IDs (`CV-1001`, `CV-1002`, etc.) via PostgreSQL sequence and trigger.
  - Every status change and department assignment writes an immutable record to `public.complaint_status_history`.
  - Only the original submitter can **Verify & Close** or **Reopen** a `Resolved` ticket.
- **Role-Based Access Control (RBAC):**
  - `student` / `faculty_staff`: File complaints, upload photo evidence, track personal tickets, verify/reopen resolved issues, and submit campus feedback.
  - `department_coordinator`: View and triage complaints assigned to their specific department.
  - `admin`: Full campus-wide oversight, department assignment, SLA/KPI analytics, and feedback monitoring.
  - Public Sign Up is restricted strictly to `Student` and `Faculty / Staff`.
- **Image Evidence Uploads:**
  - Client-side validation for JPG, PNG, and WebP files (`<= 2 MB`), uploaded to the `complaint-attachments` Supabase Storage bucket.
- **Live Notifications & Campus Feedback:**
  - Real-time notification bell with unread counter and mark-as-read actions.
  - 1–5 star service ratings and suggestions stored in `public.feedback` with dynamic Recharts analytics.
- **Swiss Editorial Design System:**
  - Matte `#09070F` dark / `#FFFFFF` light canvas, `1px` hairline borders, `#7C3AED` Electric Violet accents, and **Ranade** / **Ubuntu** / **Nunito** / **Ubuntu Mono** typography.
  - Responsive desktop (`1440px+`) and mobile (`375px+`) layouts with `prefers-reduced-motion` accessibility support.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React
- **Charts:** Recharts
- **Backend & Auth:** Supabase (`@supabase/supabase-js` — Auth, PostgreSQL, RLS, Storage)

---

## Project Structure

```text
CampusVoice/
├── index.html                        # Font imports (Ranade, Nunito, Ubuntu, Ubuntu Mono)
├── supabase_schema.sql               # Complete PostgreSQL schema, triggers, views, RLS & storage
├── .env.example                      # Environment variable template
├── src/
│   ├── App.tsx                       # Root router with ProtectedRoute guards & toast banner
│   ├── index.css                     # Tailwind v4 @theme tokens & motion keyframes
│   ├── components/
│   │   ├── AppShell.tsx              # Responsive header, sidebar, notification bell & mobile nav
│   │   ├── CampusVoiceLogo.tsx       # Brand mark
│   │   ├── ProtectedRoute.tsx        # Auth & role-based route guard
│   │   └── StatusPill.tsx            # Semantic status & urgency badges
│   ├── context/
│   │   └── CampusVoiceContext.tsx    # Auth session, RBAC routing & live Supabase state
│   ├── hooks/
│   │   └── useCountUp.ts             # Accessible KPI count-up hook
│   ├── pages/
│   │   ├── LandingPage.tsx           # Public landing page
│   │   ├── AuthPage.tsx              # Sign In, Sign Up & Password Reset
│   │   ├── StudentDashboardPage.tsx  # Student/Faculty workspace
│   │   ├── SubmitComplaintPage.tsx   # Grievance intake form & submission receipt
│   │   ├── MyComplaintsPage.tsx      # 7-stage timeline tracking, verify & reopen
│   │   ├── FeedbackPage.tsx          # Campus service ratings & suggestions
│   │   ├── AdminDashboardPage.tsx    # Admin/Coordinator KPIs, charts & triage
│   │   ├── ComplaintManagementPage.tsx # Filterable complaint table & slide-over drawer
│   │   └── UserProfilePage.tsx       # Account details, Change Email, Reset Password & Sign Out
│   └── services/
│       ├── supabaseClient.js         # Supabase client initialization
│       └── campusVoiceApi.js         # Live PostgreSQL & Storage API operations
└── package.json
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** (v20+ recommended)
- A **Supabase** project

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and add your Supabase project URL and anon/publishable key:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 4. Initialize the Database
1. Open your **Supabase Dashboard → SQL Editor**.
2. Paste and run the contents of [`supabase_schema.sql`](./supabase_schema.sql).
   - This creates all tables (`profiles`, `complaints`, `complaint_authors`, `complaint_status_history`, `feedback`, `notifications`), the `complaints_masked` view, `CV-1001` ticket ID sequence/trigger, `on_auth_user_created` profile trigger, strict RLS policies, and the `complaint-attachments` storage bucket.

### 5. Run Locally
```bash
npm run dev
```
The app will be available at `http://localhost:3000/`.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server on port `3000` |
| `npm run build` | Build the production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |

---

## Role Assignment

- **Public Sign Up (`/auth`):** New users can register as `Student` or `Faculty / Staff`.
- **Elevated Roles:** `department_coordinator` and `admin` roles cannot be self-assigned during public registration. Assign them directly in `public.profiles` via the Supabase Dashboard or SQL Editor:
  ```sql
  UPDATE public.profiles
  SET role = 'department_coordinator', department = 'Network Operations'
  WHERE email = 'coordinator@campus.edu';
  ```

---

## License

SPDX-License-Identifier: Apache-2.0
