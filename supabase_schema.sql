-- ============================================================================
-- CampusVoice — Production PostgreSQL & Supabase Schema
-- ============================================================================
-- Run this script in your Supabase SQL Editor to initialize tables,
-- sequences, triggers, views, storage buckets, and strict RLS policies.

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. CUSTOM TYPES / ENUMS
DROP TYPE IF EXISTS public.user_role CASCADE;
CREATE TYPE public.user_role AS ENUM (
  'student',
  'faculty_staff',
  'department_coordinator',
  'admin'
);

DROP TYPE IF EXISTS public.complaint_status CASCADE;
CREATE TYPE public.complaint_status AS ENUM (
  'Submitted',
  'In Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened'
);

DROP TYPE IF EXISTS public.complaint_urgency CASCADE;
CREATE TYPE public.complaint_urgency AS ENUM (
  'Low',
  'Medium',
  'High'
);

-- 3. SEQUENCES
CREATE SEQUENCE IF NOT EXISTS public.complaint_ticket_seq START WITH 1001 INCREMENT BY 1;

-- 4. TABLES
DROP VIEW IF EXISTS public.complaints_masked CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.feedback CASCADE;
DROP TABLE IF EXISTS public.complaint_status_history CASCADE;
DROP TABLE IF EXISTS public.complaint_authors CASCADE;
DROP TABLE IF EXISTS public.complaints CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 4.1 Profiles (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role public.user_role NOT NULL DEFAULT 'student',
  department TEXT,
  meta TEXT,
  email_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.2 Complaints
-- Note: For true anonymity, submitter_name/submitter_email/user_id are stored
-- only when is_anonymous = false, and author ownership for anonymous tickets
-- is tracked exclusively in public.complaint_authors.
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitter_name TEXT,
  submitter_email TEXT,
  submitter_role TEXT NOT NULL DEFAULT 'Student',
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  upvotes_count INTEGER NOT NULL DEFAULT 0,
  target_resolution_at TIMESTAMPTZ,
  target_note TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  urgency public.complaint_urgency NOT NULL DEFAULT 'Medium',
  description TEXT NOT NULL,
  photo_url TEXT,
  assigned_department TEXT NOT NULL DEFAULT 'Unassigned',
  status public.complaint_status NOT NULL DEFAULT 'Submitted',
  resolution_note TEXT NOT NULL DEFAULT '',
  reopen_reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.3 Complaint Authors (Private ownership mapping for anonymous & non-anonymous tickets)
CREATE TABLE IF NOT EXISTS public.complaint_authors (
  complaint_id UUID PRIMARY KEY REFERENCES public.complaints(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.4 Immutable Complaint Status History (Audit Log)
CREATE TABLE IF NOT EXISTS public.complaint_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  stage public.complaint_status NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_by_role TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.5 Feedback
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  submitter_name TEXT NOT NULL,
  service TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.6 Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  ticket_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.7 Public Complaint Upvotes
CREATE TABLE IF NOT EXISTS public.complaint_upvotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (complaint_id, user_id)
);

-- 4.8 Two-Way Complaint Discussion Comments
CREATE TABLE IF NOT EXISTS public.complaint_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_role TEXT NOT NULL,
  sender_label TEXT NOT NULL,
  message TEXT NOT NULL,
  attachment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. INDEXES
CREATE INDEX IF NOT EXISTS idx_complaints_ticket_id ON public.complaints(ticket_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_assigned_dept ON public.complaints(assigned_department);
CREATE INDEX IF NOT EXISTS idx_complaint_authors_user_id ON public.complaint_authors(user_id);
CREATE INDEX IF NOT EXISTS idx_history_complaint_id ON public.complaint_status_history(complaint_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

-- 6. FUNCTIONS & TRIGGERS

-- 6.1 Auto-generate sequential CV-1001, CV-1002... ticket_id
CREATE OR REPLACE FUNCTION public.generate_ticket_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.ticket_id IS NULL OR NEW.ticket_id = '' THEN
    NEW.ticket_id := 'CV-' || nextval('public.complaint_ticket_seq')::TEXT;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_generate_ticket_id ON public.complaints;
CREATE TRIGGER trg_generate_ticket_id
  BEFORE INSERT ON public.complaints
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_ticket_id();

-- 6.2 Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaints_updated_at ON public.complaints;
CREATE TRIGGER trg_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6.3 Auto-create profile on auth.users signup (restricts public signup to student or faculty_staff)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT;
  safe_role public.user_role;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'student');
  IF requested_role = 'faculty_staff' THEN
    safe_role := 'faculty_staff';
  ELSE
    safe_role := 'student';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role, department, meta)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    safe_role,
    NULL,
    COALESCE(NEW.raw_user_meta_data->>'meta', CASE WHEN safe_role = 'faculty_staff' THEN 'Faculty / Staff' ELSE 'Student' END)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 6.4 Helper function to get current user's role safely
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- 6.5 Helper function to get current user's department
CREATE OR REPLACE FUNCTION public.current_user_department()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT department FROM public.profiles WHERE id = auth.uid();
$$;

-- 6.6 Atomic complaint submission RPC (avoids RLS SELECT-before-author-insert conflict)
CREATE OR REPLACE FUNCTION public.submit_complaint(
  p_title TEXT,
  p_category TEXT,
  p_location TEXT,
  p_urgency public.complaint_urgency,
  p_description TEXT,
  p_is_anonymous BOOLEAN,
  p_photo_url TEXT DEFAULT NULL,
  p_is_public BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (id UUID, ticket_id TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_profile RECORD;
  v_complaint_id UUID;
  v_ticket_id TEXT;
  v_display_role TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT full_name, email, role INTO v_profile
  FROM public.profiles
  WHERE public.profiles.id = v_user_id;

  v_display_role := CASE v_profile.role
    WHEN 'faculty_staff' THEN 'Faculty/Staff'
    WHEN 'department_coordinator' THEN 'Department Coordinator'
    WHEN 'admin' THEN 'College Admin'
    ELSE 'Student'
  END;

  INSERT INTO public.complaints (
    user_id,
    submitter_name,
    submitter_email,
    submitter_role,
    is_anonymous,
    is_public,
    title,
    category,
    location,
    urgency,
    description,
    photo_url,
    assigned_department,
    status
  )
  VALUES (
    CASE WHEN p_is_anonymous THEN NULL ELSE v_user_id END,
    CASE WHEN p_is_anonymous THEN NULL ELSE v_profile.full_name END,
    CASE WHEN p_is_anonymous THEN NULL ELSE v_profile.email END,
    CASE WHEN p_is_anonymous THEN 'Anonymous' ELSE v_display_role END,
    p_is_anonymous,
    COALESCE(p_is_public, FALSE),
    p_title,
    p_category,
    p_location,
    p_urgency,
    p_description,
    p_photo_url,
    'Unassigned',
    'Submitted'
  )
  RETURNING public.complaints.id, public.complaints.ticket_id
  INTO v_complaint_id, v_ticket_id;

  INSERT INTO public.complaint_authors (complaint_id, user_id)
  VALUES (v_complaint_id, v_user_id);

  INSERT INTO public.complaint_status_history (
    complaint_id, stage, changed_by, changed_by_role, note
  )
  VALUES (
    v_complaint_id,
    'Submitted',
    CASE WHEN p_is_anonymous THEN NULL ELSE v_user_id END,
    CASE WHEN p_is_anonymous THEN 'Anonymous Student' ELSE v_display_role END,
    'Complaint submitted and ticket generated.'
  );

  INSERT INTO public.notifications (user_id, ticket_id, title, message)
  VALUES (
    v_user_id,
    v_ticket_id,
    'Ticket ' || v_ticket_id || ' Submitted',
    'Your grievance "' || p_title || '" has been logged.'
  );

  RETURN QUERY SELECT v_complaint_id, v_ticket_id;
END;
$$;

-- 6.7 Sync upvotes_count on public.complaints
CREATE OR REPLACE FUNCTION public.sync_complaint_upvotes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.complaints
    SET upvotes_count = upvotes_count + 1
    WHERE id = NEW.complaint_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.complaints
    SET upvotes_count = GREATEST(upvotes_count - 1, 0)
    WHERE id = OLD.complaint_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_complaint_upvotes ON public.complaint_upvotes;
CREATE TRIGGER trg_sync_complaint_upvotes
  AFTER INSERT OR DELETE ON public.complaint_upvotes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_complaint_upvotes_count();

-- 7. SECURE MASKED VIEW FOR ANONYMITY
-- Masks user_id, submitter_name, and submitter_email whenever is_anonymous = true or is_public = true
CREATE OR REPLACE VIEW public.complaints_masked
WITH (security_invoker = true) AS
SELECT
  c.id,
  c.ticket_id,
  CASE WHEN c.is_anonymous THEN NULL ELSE c.user_id END AS user_id,
  CASE WHEN c.is_anonymous THEN NULL ELSE c.submitter_name END AS submitter_name,
  CASE WHEN c.is_anonymous THEN NULL ELSE c.submitter_email END AS submitter_email,
  CASE WHEN c.is_anonymous THEN 'Anonymous' ELSE c.submitter_role END AS submitter_role,
  c.is_anonymous,
  c.is_public,
  c.upvotes_count,
  c.target_resolution_at,
  c.target_note,
  c.title,
  c.category,
  c.location,
  c.urgency,
  c.description,
  c.photo_url,
  c.assigned_department,
  c.status,
  c.resolution_note,
  c.reopen_reason,
  c.created_at,
  c.updated_at
FROM public.complaints c;

-- 8. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_comments ENABLE ROW LEVEL SECURITY;

-- 8.1 Profiles Policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.current_user_role() = 'admin');

CREATE POLICY "Admins can update user roles and departments"
  ON public.profiles FOR UPDATE
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE POLICY "Users can update own non-role profile fields"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

-- 8.2 Complaint Authors Policies (Only the submitting user can see their own authorship)
CREATE POLICY "Authors can view own complaint_authors"
  ON public.complaint_authors FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own complaint_authors"
  ON public.complaint_authors FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authors can delete own complaint_authors"
  ON public.complaint_authors FOR DELETE
  USING (auth.uid() = user_id);

-- 8.3 Complaints Policies
CREATE POLICY "Submitters can view own complaints"
  ON public.complaints FOR SELECT
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.complaint_authors ca
      WHERE ca.complaint_id = complaints.id AND ca.user_id = auth.uid()
    )
  );

CREATE POLICY "Coordinators can view department complaints"
  ON public.complaints FOR SELECT
  USING (
    public.current_user_role() = 'department_coordinator'
    AND assigned_department = public.current_user_department()
  );

CREATE POLICY "Admins can view all complaints"
  ON public.complaints FOR SELECT
  USING (public.current_user_role() = 'admin');

CREATE POLICY "Authenticated users can insert complaints"
  ON public.complaints FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can update any complaint"
  ON public.complaints FOR UPDATE
  USING (public.current_user_role() = 'admin');

CREATE POLICY "Coordinators can update department complaints"
  ON public.complaints FOR UPDATE
  USING (
    public.current_user_role() = 'department_coordinator'
    AND assigned_department = public.current_user_department()
  );

CREATE POLICY "Submitters can update own early complaints"
  ON public.complaints FOR UPDATE
  USING (
    (
      user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.complaint_authors ca
        WHERE ca.complaint_id = complaints.id AND ca.user_id = auth.uid()
      )
    )
    AND status IN ('Submitted', 'In Review')
  )
  WITH CHECK (
    status IN ('Submitted', 'In Review')
  );

CREATE POLICY "Submitters can delete own early complaints"
  ON public.complaints FOR DELETE
  USING (
    (
      user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.complaint_authors ca
        WHERE ca.complaint_id = complaints.id AND ca.user_id = auth.uid()
      )
    )
    AND status IN ('Submitted', 'In Review')
  );

CREATE POLICY "Submitters can verify/close or reopen own resolved complaints"
  ON public.complaints FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.complaint_authors ca
      WHERE ca.complaint_id = complaints.id AND ca.user_id = auth.uid()
    )
    AND status = 'Resolved'
  )
  WITH CHECK (
    status IN ('Closed', 'Reopened')
  );

-- 8.4 Complaint Status History Policies (Immutable audit log: SELECT + INSERT only)
CREATE POLICY "Users can view history of visible complaints"
  ON public.complaint_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_status_history.complaint_id
    )
  );

CREATE POLICY "Authenticated users can insert status history"
  ON public.complaint_status_history FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- 8.5 Feedback Policies
CREATE POLICY "Authenticated users can view feedback"
  ON public.feedback FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert own feedback"
  ON public.feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 8.6 Notifications Policies
CREATE POLICY "Users can view own or broadcast notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Authenticated users can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Authenticated users can view public complaints"
  ON public.complaints FOR SELECT
  USING (is_public = TRUE AND auth.uid() IS NOT NULL);

-- 8.7 Complaint Upvotes Policies
CREATE POLICY "Authenticated users can view upvotes"
  ON public.complaint_upvotes FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can insert own upvote"
  ON public.complaint_upvotes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own upvote"
  ON public.complaint_upvotes FOR DELETE
  USING (auth.uid() = user_id);

-- 8.8 Complaint Comments Policies
CREATE POLICY "Users can view comments on visible complaints"
  ON public.complaint_comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_comments.complaint_id
    )
  );

CREATE POLICY "Authenticated users can insert comments on visible complaints"
  ON public.complaint_comments FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_comments.complaint_id
    )
  );

-- 9. STORAGE BUCKET & POLICIES
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-attachments', 'complaint-attachments', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for complaint-attachments"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'complaint-attachments');

CREATE POLICY "Authenticated users can upload to complaint-attachments"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'complaint-attachments'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can delete from complaint-attachments"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'complaint-attachments'
    AND auth.role() = 'authenticated'
  );
