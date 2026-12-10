-- ============================================================================
-- CampusVoice — Standalone Demo Seed Script (seed_demo_data.sql)
-- ============================================================================
-- Run this script in your Supabase Dashboard -> SQL Editor.
-- It resets all demo/user data, creates 12 login accounts (Password: Campus@123),
-- seeds 45 complaints (5 per category across all 9 categories and 5 workflow stages),
-- and seeds 9 service feedback entries.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. CLEAN DATABASE RESET
-- ============================================================================
TRUNCATE TABLE
  public.complaint_comments,
  public.complaint_upvotes,
  public.complaint_status_history,
  public.complaint_authors,
  public.notifications,
  public.feedback,
  public.wifi_it,
  public.infrastructure,
  public.academics,
  public.hostel,
  public.canteen,
  public.transportation,
  public.safety,
  public.administration,
  public.general_issues,
  public.complaints,
  public.student_faculty_accounts,
  public.admin_coordinator_accounts,
  public.profiles
RESTART IDENTITY CASCADE;

DELETE FROM auth.identities;
DELETE FROM auth.users;

ALTER SEQUENCE public.complaint_ticket_seq RESTART WITH 1001;

-- ============================================================================
-- 2. CREATE 12 FRESH LOGIN ACCOUNTS + 45 SAMPLE COMPLAINTS + 9 FEEDBACK ROWS
-- ============================================================================
DO $$
DECLARE
  v_student_id UUID := gen_random_uuid();
  v_faculty_id UUID := gen_random_uuid();
  v_admin_id   UUID := gen_random_uuid();

  v_coord_wifi       UUID := gen_random_uuid();
  v_coord_infra      UUID := gen_random_uuid();
  v_coord_academics  UUID := gen_random_uuid();
  v_coord_hostel     UUID := gen_random_uuid();
  v_coord_canteen    UUID := gen_random_uuid();
  v_coord_transport  UUID := gen_random_uuid();
  v_coord_safety     UUID := gen_random_uuid();
  v_coord_admin      UUID := gen_random_uuid();
  v_coord_general    UUID := gen_random_uuid();

  v_pw_hash TEXT := crypt('Campus@123', gen_salt('bf'));
  v_c RECORD;
  v_cid UUID;
  v_tid TEXT;
BEGIN
  -- --------------------------------------------------------------------------
  -- Helper inline inserts for auth.users + auth.identities
  -- --------------------------------------------------------------------------
  -- 1. Student: Aarav Sharma
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_student_id, 'authenticated', 'authenticated',
    'student@campusvoice.edu', v_pw_hash, NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Aarav Sharma","role":"student","meta":"B.Tech CSE • Year 3"}',
    NOW(), NOW(), '', '', '', ''
  );
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), v_student_id, jsonb_build_object('sub', v_student_id::TEXT, 'email', 'student@campusvoice.edu'), 'email', v_student_id::TEXT, NOW(), NOW(), NOW());

  -- 2. Faculty / Staff: Prof. Ananya Kulkarni
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_faculty_id, 'authenticated', 'authenticated',
    'faculty@campusvoice.edu', v_pw_hash, NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Prof. Ananya Kulkarni","role":"faculty_staff","meta":"Associate Professor, CSE"}',
    NOW(), NOW(), '', '', '', ''
  );
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), v_faculty_id, jsonb_build_object('sub', v_faculty_id::TEXT, 'email', 'faculty@campusvoice.edu'), 'email', v_faculty_id::TEXT, NOW(), NOW(), NOW());

  -- 3. College Admin: Dr. Meera Nair
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_admin_id, 'authenticated', 'authenticated',
    'admin@campusvoice.edu', v_pw_hash, NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Dr. Meera Nair","meta":"Dean of Student Affairs"}',
    NOW(), NOW(), '', '', '', ''
  );
  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), v_admin_id, jsonb_build_object('sub', v_admin_id::TEXT, 'email', 'admin@campusvoice.edu'), 'email', v_admin_id::TEXT, NOW(), NOW(), NOW());

  -- 4-12. 9 Department Coordinators
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES
    ('00000000-0000-0000-0000-000000000000', v_coord_wifi, 'authenticated', 'authenticated', 'coord.wifi@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Karthik Nair"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_infra, 'authenticated', 'authenticated', 'coord.infra@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rajesh Verma"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_academics, 'authenticated', 'authenticated', 'coord.academics@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Dr. Sunita Rao"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_hostel, 'authenticated', 'authenticated', 'coord.hostel@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Vikram Deshmukh"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_canteen, 'authenticated', 'authenticated', 'coord.canteen@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Priya Menon"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_transport, 'authenticated', 'authenticated', 'coord.transport@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Suresh Gowda"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_safety, 'authenticated', 'authenticated', 'coord.safety@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Capt. Arjun Hegde"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_admin, 'authenticated', 'authenticated', 'coord.admin@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Deepa Krishnan"}', NOW(), NOW(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_coord_general, 'authenticated', 'authenticated', 'coord.general@campusvoice.edu', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rohan Joshi"}', NOW(), NOW(), '', '', '', '');

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES
    (gen_random_uuid(), v_coord_wifi, jsonb_build_object('sub', v_coord_wifi::TEXT, 'email', 'coord.wifi@campusvoice.edu'), 'email', v_coord_wifi::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_infra, jsonb_build_object('sub', v_coord_infra::TEXT, 'email', 'coord.infra@campusvoice.edu'), 'email', v_coord_infra::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_academics, jsonb_build_object('sub', v_coord_academics::TEXT, 'email', 'coord.academics@campusvoice.edu'), 'email', v_coord_academics::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_hostel, jsonb_build_object('sub', v_coord_hostel::TEXT, 'email', 'coord.hostel@campusvoice.edu'), 'email', v_coord_hostel::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_canteen, jsonb_build_object('sub', v_coord_canteen::TEXT, 'email', 'coord.canteen@campusvoice.edu'), 'email', v_coord_canteen::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_transport, jsonb_build_object('sub', v_coord_transport::TEXT, 'email', 'coord.transport@campusvoice.edu'), 'email', v_coord_transport::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_safety, jsonb_build_object('sub', v_coord_safety::TEXT, 'email', 'coord.safety@campusvoice.edu'), 'email', v_coord_safety::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_admin, jsonb_build_object('sub', v_coord_admin::TEXT, 'email', 'coord.admin@campusvoice.edu'), 'email', v_coord_admin::TEXT, NOW(), NOW(), NOW()),
    (gen_random_uuid(), v_coord_general, jsonb_build_object('sub', v_coord_general::TEXT, 'email', 'coord.general@campusvoice.edu'), 'email', v_coord_general::TEXT, NOW(), NOW(), NOW());

  -- Sync public.profiles for elevated roles
  UPDATE public.profiles SET full_name = 'Dr. Meera Nair', role = 'admin', department = 'All Departments', meta = 'Dean of Student Affairs' WHERE id = v_admin_id;
  UPDATE public.profiles SET full_name = 'Karthik Nair', role = 'department_coordinator', department = 'Network Operations', meta = 'Wi-Fi and IT Coordinator' WHERE id = v_coord_wifi;
  UPDATE public.profiles SET full_name = 'Rajesh Verma', role = 'department_coordinator', department = 'Infrastructure & Civil', meta = 'Infrastructure Coordinator' WHERE id = v_coord_infra;
  UPDATE public.profiles SET full_name = 'Dr. Sunita Rao', role = 'department_coordinator', department = 'Academic Affairs', meta = 'Academics Coordinator' WHERE id = v_coord_academics;
  UPDATE public.profiles SET full_name = 'Vikram Deshmukh', role = 'department_coordinator', department = 'Hostel Maintenance', meta = 'Hostel Coordinator' WHERE id = v_coord_hostel;
  UPDATE public.profiles SET full_name = 'Priya Menon', role = 'department_coordinator', department = 'Canteen Committee', meta = 'Canteen Coordinator' WHERE id = v_coord_canteen;
  UPDATE public.profiles SET full_name = 'Suresh Gowda', role = 'department_coordinator', department = 'Transport & Fleet', meta = 'Transportation Coordinator' WHERE id = v_coord_transport;
  UPDATE public.profiles SET full_name = 'Capt. Arjun Hegde', role = 'department_coordinator', department = 'Campus Security', meta = 'Safety Coordinator' WHERE id = v_coord_safety;
  UPDATE public.profiles SET full_name = 'Deepa Krishnan', role = 'department_coordinator', department = 'Student Administration', meta = 'Administration Coordinator' WHERE id = v_coord_admin;
  UPDATE public.profiles SET full_name = 'Rohan Joshi', role = 'department_coordinator', department = 'General Issues', meta = 'General Issues Coordinator' WHERE id = v_coord_general;

  -- Populate separate credential tables (including visible password column)
  INSERT INTO public.student_faculty_accounts (id, full_name, email, password, role, department, roll_or_staff_id)
  VALUES
    (v_student_id, 'Aarav Sharma', 'student@campusvoice.edu', 'Campus@123', 'student', 'Computer Science & Engineering', 'B.Tech CSE • Year 3'),
    (v_faculty_id, 'Prof. Ananya Kulkarni', 'faculty@campusvoice.edu', 'Campus@123', 'faculty_staff', 'Computer Science & Engineering', 'Associate Professor, CSE');

  INSERT INTO public.admin_coordinator_accounts (id, full_name, email, password, role, department, staff_id)
  VALUES
    (v_admin_id, 'Dr. Meera Nair', 'admin@campusvoice.edu', 'Campus@123', 'admin', 'All Departments', 'Dean of Student Affairs'),
    (v_coord_wifi, 'Karthik Nair', 'coord.wifi@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Network Operations', 'COORD-WIFI-01'),
    (v_coord_infra, 'Rajesh Verma', 'coord.infra@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Infrastructure & Civil', 'COORD-INFRA-02'),
    (v_coord_academics, 'Dr. Sunita Rao', 'coord.academics@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Academic Affairs', 'COORD-ACAD-03'),
    (v_coord_hostel, 'Vikram Deshmukh', 'coord.hostel@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Hostel Maintenance', 'COORD-HOSTEL-04'),
    (v_coord_canteen, 'Priya Menon', 'coord.canteen@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Canteen Committee', 'COORD-CANTEEN-05'),
    (v_coord_transport, 'Suresh Gowda', 'coord.transport@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Transport & Fleet', 'COORD-TRANS-06'),
    (v_coord_safety, 'Capt. Arjun Hegde', 'coord.safety@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Campus Security', 'COORD-SAFE-07'),
    (v_coord_admin, 'Deepa Krishnan', 'coord.admin@campusvoice.edu', 'Campus@123', 'department_coordinator', 'Student Administration', 'COORD-ADMIN-08'),
    (v_coord_general, 'Rohan Joshi', 'coord.general@campusvoice.edu', 'Campus@123', 'department_coordinator', 'General Issues', 'COORD-GEN-09');

  -- --------------------------------------------------------------------------
  -- 3. SEED 9 CATEGORIES x 5 WORKFLOW STAGES (45 SAMPLE COMPLAINTS)
  -- --------------------------------------------------------------------------
  FOR v_c IN
    SELECT * FROM (
      VALUES
        ('Wi-Fi and IT', 'Network Operations', v_coord_wifi, 'Karthik Nair',
          'Central Library 2nd floor Wi-Fi drops every 10 minutes', 'Central Library, 2nd Floor', 'Students cannot stay connected during evening research hours due to frequent AP disconnects.',
          'Block B lab Wi-Fi router offline since morning', 'Academic Block B, Lab 204', 'All 40 systems lost wireless internet connectivity before afternoon practicals.',
          'Smart classroom projector HDMI port malfunctioning', 'Lecture Hall 302', 'Projector flickers and loses signal mid-lecture on faculty laptops.',
          'Student portal login timeout during course registration', 'Campus IT Helpdesk', 'Portal authentication server timed out under peak load.', 'Increased connection pool and restarted auth gateway.',
          'CSE Lab 1 Ethernet switch port failure', 'CSE Block, Lab 1', 'Ten workstations had no LAN link due to a faulty switch.', 'Replaced 24-port gigabit switch and verified all ports.'
        ),
        ('Infrastructure', 'Infrastructure & Civil', v_coord_infra, 'Rajesh Verma',
          'Academic Block C 2nd floor washroom water not available', 'Academic Block C, 2nd Floor', 'Water supply in the washroom taps has been completely dry since yesterday morning.',
          'Main auditorium AC cooling insufficient during seminars', 'Main Auditorium', 'Air conditioning units are blowing warm air during afternoon events.',
          'North Block stairwell ceiling water leakage', 'North Academic Block', 'Rainwater is dripping near the 1st floor electrical panel.',
          'Drinking water cooler near Mechanical Block not chilled', 'Mechanical Block', 'Cooler compressor failed and water dispenses warm.', 'Replaced thermostat and serviced compressor unit.',
          'Broken lecture hall benches in Room 108', 'Academic Block A, Room 108', 'Four student benches had loose metal frames.', 'Welded and reinforced all damaged bench frames.'
        ),
        ('Academics', 'Academic Affairs', v_coord_academics, 'Dr. Sunita Rao',
          'Lab timetable clash between OS and DBMS sections', 'CSE Department', 'Two mandatory third-year practicals are scheduled in overlapping afternoon slots.',
          'Internal assessment marks missing on student grade sheet', 'Examination Cell', 'Mid-semester quiz marks for Section B have not been published.',
          'Updated syllabus PDF not uploaded for Elective IV', 'ECE Department', 'Students need the revised unit-wise syllabus before midterms.',
          'Extra tutorial hours needed for Engineering Mathematics', 'Science Block', 'Students requested an additional weekly problem-solving session.', 'Scheduled extra Friday tutorial slot in LH-104.',
          'Projector & lab manual shortage in Physics Lab', 'Physics Lab 2', 'Insufficient printed manuals for the new batch.', 'Printed 60 additional lab manuals and distributed them.'
        ),
        ('Hostel', 'Hostel Maintenance', v_coord_hostel, 'Vikram Deshmukh',
          'Hostel B 3rd floor solar geyser not heating water', 'Hostel Block B, 3rd Floor', 'Hot water is unavailable in the morning hours for residents.',
          'Broken window latch in Hostel A Room 214', 'Hostel Block A, Room 214', 'Window does not lock properly during windy weather.',
          'Hostel mess dining hall ceiling fans making loud noise', 'Hostel Mess Hall', 'Two ceiling fans wobble and need immediate balancing.',
          'Hostel C laundry room washing machine drain blocked', 'Hostel Block C', 'Water overflows onto the floor during spin cycles.', 'Cleared drain line and tested two full wash cycles.',
          'Damaged mattress replacement request in Hostel D', 'Hostel Block D, Room 109', 'Spring mattress has sagged and needs replacement.', 'Issued a new orthopedic mattress to Room 109.'
        ),
        ('Canteen', 'Canteen Committee', v_coord_canteen, 'Priya Menon',
          'Long lunch queue at Main Canteen due to single billing counter', 'Main Campus Canteen', 'Students wait 25+ minutes between classes during the 1 PM rush.',
          'Handwash sink soap dispensers empty in Canteen', 'Main Campus Canteen', 'Both dispensers near the dining exit have been empty for two days.',
          'Food quality and temperature check requested for evening snacks', 'Mini Cafeteria', 'Snacks served after 4 PM are often cold.',
          'Drinking water filter cartridge overdue at Food Court', 'Central Food Court', 'Water tastes slightly metallic; filter needs replacement.', 'Replaced RO membrane and UV cartridge; TDS tested at 45 ppm.',
          'Cleanliness of outdoor canteen tables after lunch', 'Canteen Patio', 'Used plates were not cleared promptly during peak hours.', 'Added two dedicated clearing staff for 12:30–2:30 PM.'
        ),
        ('Transportation', 'Transport & Fleet', v_coord_transport, 'Suresh Gowda',
          'Route 4 morning college bus arriving 20 minutes late', 'City Center Pickup', 'Students miss the first 8:30 AM lecture twice a week.',
          'Overcrowding on evening campus shuttle at 5:15 PM', 'Main Gate Bus Bay', 'More than 15 students have to stand during the return trip.',
          'Bus Route 2 AC vent leaking condensation', 'Bus KA-01-CV-204', 'Water drips onto the rear window seats.',
          'Two-wheeler parking shed lighting insufficient at night', 'East Gate Parking', 'Parking bay is poorly lit after 6:30 PM.', 'Installed 4 new LED floodlights under the parking shed.',
          'Speed breaker repainting needed near Campus Main Gate', 'Main Gate Driveway', 'Faded yellow stripes make the speed bump hard to spot.', 'Repainted reflective yellow markings across the gate.'
        ),
        ('Safety', 'Campus Security', v_coord_safety, 'Capt. Arjun Hegde',
          'Streetlight outage along path between Library and Hostel B', 'Library–Hostel Pathway', 'Three consecutive poles are dark after sunset.',
          'CCTV camera offline near South Bicycle Stand', 'South Gate', 'Camera indicator light is off since last week.',
          'Unauthorized visitor entry reported at East Side Gate', 'East Side Gate', 'ID verification was skipped during morning peak traffic.',
          'Fire extinguisher pressure gauge in red zone', 'Chemistry Block, 1st Floor', 'Extinguisher near Lab 2 needs refilling.', 'Replaced with a freshly certified ABC fire extinguisher.',
          'Emergency helpline signage faded in Sports Complex', 'Sports Complex', 'Campus security numbers need clear high-contrast boards.', 'Mounted new reflective emergency contact boards.'
        ),
        ('Administration', 'Student Administration', v_coord_admin, 'Deepa Krishnan',
          'Delay in issuing bonafide certificate for internship', 'Admin Block, Counter 2', 'Applied 10 days ago; company deadline is this Friday.',
          'Scholarship verification status not updated on portal', 'Accounts & Scholarship Office', 'Submitted income documents two weeks back.',
          'ID card reprint request pending for damaged RFID chip', 'Student Services Office', 'RFID card no longer scans at the library turnstile.',
          'Fee receipt download error for Semester 5', 'Accounts Section', 'PDF receipt link shows blank page after payment.', 'Regenerated and emailed verified fee receipt PDF.',
          'Name spelling correction in provisional transcript', 'Registrar Office', 'Middle initial was omitted in the draft printout.', 'Corrected spelling and issued updated transcript.'
        ),
        ('General Issues', 'General Issues', v_coord_general, 'Rohan Joshi',
          'Stray dog pack gathering near Student Activity Center', 'Student Activity Center', 'Students feel hesitant walking past the plaza at dusk.',
          'Lost & Found desk hours too short for evening students', 'Main Reception', 'Desk closes at 4 PM before evening clubs finish.',
          'Directional campus map boards missing near New Block', 'New Academic Block', 'Visitors and first-year students struggle to find seminar rooms.',
          'Recycling bins overflowing near Main Lawn', 'Central Lawn', 'Paper and plastic bins need more frequent emptying.', 'Doubled housekeeping pickup frequency around Central Lawn.',
          'Notice board glass lock broken in Student Lounge', 'Student Lounge', 'Pinned club posters keep falling out.', 'Repaired lock and installed fresh felt backing.'
        )
    ) AS t(
      cat_name, dept_name, coord_id, coord_name,
      t1_title, t1_loc, t1_desc,
      t2_title, t2_loc, t2_desc,
      t3_title, t3_loc, t3_desc,
      t4_title, t4_loc, t4_desc, t4_res,
      t5_title, t5_loc, t5_desc, t5_res
    )
  LOOP

    -- Ticket 1: Submitted (Public on Campus Board + Upvotes)
    INSERT INTO public.complaints (
      user_id, submitter_name, submitter_email, submitter_role,
      is_anonymous, is_public, title, category, location, urgency, description,
      assigned_department, status
    ) VALUES (
      v_student_id, 'Aarav Sharma', 'student@campusvoice.edu', 'Student',
      FALSE, TRUE, v_c.t1_title, v_c.cat_name, v_c.t1_loc, 'High', v_c.t1_desc,
      'Unassigned', 'Submitted'
    ) RETURNING id, ticket_id INTO v_cid, v_tid;

    INSERT INTO public.complaint_authors (complaint_id, user_id) VALUES (v_cid, v_student_id);
    INSERT INTO public.complaint_upvotes (complaint_id, user_id) VALUES (v_cid, v_student_id), (v_cid, v_faculty_id);
    INSERT INTO public.complaint_status_history (complaint_id, stage, changed_by, changed_by_role, note)
    VALUES (v_cid, 'Submitted', v_student_id, 'Student', 'Complaint submitted and published to Campus Board.');

    -- Ticket 2: Assigned (Anonymous Student + complaint_authors + Target Deadline)
    INSERT INTO public.complaints (
      user_id, submitter_name, submitter_email, submitter_role,
      is_anonymous, is_public, title, category, location, urgency, description,
      assigned_department, status, target_resolution_at, target_note
    ) VALUES (
      NULL, NULL, NULL, 'Anonymous',
      TRUE, TRUE, v_c.t2_title, v_c.cat_name, v_c.t2_loc, 'High', v_c.t2_desc,
      v_c.dept_name, 'Assigned', NOW() + INTERVAL '36 hours', 'Assigned to ' || v_c.dept_name || ' for priority inspection.'
    ) RETURNING id, ticket_id INTO v_cid, v_tid;

    INSERT INTO public.complaint_authors (complaint_id, user_id) VALUES (v_cid, v_student_id);
    INSERT INTO public.complaint_upvotes (complaint_id, user_id) VALUES (v_cid, v_student_id);
    INSERT INTO public.complaint_status_history (complaint_id, stage, changed_by, changed_by_role, note)
    VALUES
      (v_cid, 'Submitted', NULL, 'Anonymous Student', 'Complaint submitted anonymously.'),
      (v_cid, 'Assigned', v_admin_id, 'College Admin (Dr. Meera Nair)', 'Assigned to ' || v_c.dept_name || ' with 36h target.');

    -- Ticket 3: In Progress (Faculty Submitter + 2-message discussion thread)
    INSERT INTO public.complaints (
      user_id, submitter_name, submitter_email, submitter_role,
      is_anonymous, is_public, title, category, location, urgency, description,
      assigned_department, status, target_resolution_at, target_note
    ) VALUES (
      v_faculty_id, 'Prof. Ananya Kulkarni', 'faculty@campusvoice.edu', 'Faculty/Staff',
      FALSE, FALSE, v_c.t3_title, v_c.cat_name, v_c.t3_loc, 'Medium', v_c.t3_desc,
      v_c.dept_name, 'In Progress', NOW() + INTERVAL '18 hours', 'Technician dispatched for on-site verification.'
    ) RETURNING id, ticket_id INTO v_cid, v_tid;

    INSERT INTO public.complaint_authors (complaint_id, user_id) VALUES (v_cid, v_faculty_id);
    INSERT INTO public.complaint_status_history (complaint_id, stage, changed_by, changed_by_role, note)
    VALUES
      (v_cid, 'Submitted', v_faculty_id, 'Faculty/Staff', 'Submitted by faculty member.'),
      (v_cid, 'Assigned', v_admin_id, 'College Admin (Dr. Meera Nair)', 'Assigned to ' || v_c.dept_name || '.'),
      (v_cid, 'In Progress', v_c.coord_id, 'department_coordinator', 'Investigation started by coordinator.');

    INSERT INTO public.complaint_comments (complaint_id, sender_id, sender_role, sender_label, message)
    VALUES
      (v_cid, v_c.coord_id, 'department_coordinator', 'Department Coordinator (' || v_c.coord_name || ')', 'We have inspected ' || v_c.t3_loc || '. Could you confirm if this occurs all day?'),
      (v_cid, v_faculty_id, 'student', 'Prof. Ananya Kulkarni', 'Yes, it has been happening consistently since yesterday morning.');

    -- Ticket 4: Resolved (Ready for Student Verification)
    INSERT INTO public.complaints (
      user_id, submitter_name, submitter_email, submitter_role,
      is_anonymous, is_public, title, category, location, urgency, description,
      assigned_department, status, resolution_note
    ) VALUES (
      v_student_id, 'Aarav Sharma', 'student@campusvoice.edu', 'Student',
      FALSE, FALSE, v_c.t4_title, v_c.cat_name, v_c.t4_loc, 'Medium', v_c.t4_desc,
      v_c.dept_name, 'Resolved', v_c.t4_res
    ) RETURNING id, ticket_id INTO v_cid, v_tid;

    INSERT INTO public.complaint_authors (complaint_id, user_id) VALUES (v_cid, v_student_id);
    INSERT INTO public.complaint_status_history (complaint_id, stage, changed_by, changed_by_role, note)
    VALUES
      (v_cid, 'Submitted', v_student_id, 'Student', 'Complaint submitted.'),
      (v_cid, 'Assigned', v_admin_id, 'College Admin (Dr. Meera Nair)', 'Assigned to ' || v_c.dept_name || '.'),
      (v_cid, 'In Progress', v_c.coord_id, 'department_coordinator', 'Work in progress.'),
      (v_cid, 'Resolved', v_c.coord_id, 'department_coordinator', v_c.t4_res);

    INSERT INTO public.notifications (user_id, ticket_id, title, message)
    VALUES (v_student_id, v_tid, 'Ticket ' || v_tid || ' — Resolved', v_c.t4_res);

    -- Ticket 5: Closed (Verified & Closed by Student)
    INSERT INTO public.complaints (
      user_id, submitter_name, submitter_email, submitter_role,
      is_anonymous, is_public, title, category, location, urgency, description,
      assigned_department, status, resolution_note
    ) VALUES (
      v_student_id, 'Aarav Sharma', 'student@campusvoice.edu', 'Student',
      FALSE, FALSE, v_c.t5_title, v_c.cat_name, v_c.t5_loc, 'Low', v_c.t5_desc,
      v_c.dept_name, 'Closed', v_c.t5_res
    ) RETURNING id, ticket_id INTO v_cid, v_tid;

    INSERT INTO public.complaint_authors (complaint_id, user_id) VALUES (v_cid, v_student_id);
    INSERT INTO public.complaint_status_history (complaint_id, stage, changed_by, changed_by_role, note)
    VALUES
      (v_cid, 'Submitted', v_student_id, 'Student', 'Complaint submitted.'),
      (v_cid, 'Assigned', v_admin_id, 'College Admin (Dr. Meera Nair)', 'Assigned to ' || v_c.dept_name || '.'),
      (v_cid, 'Resolved', v_c.coord_id, 'department_coordinator', v_c.t5_res),
      (v_cid, 'Closed', v_student_id, 'Student', 'Resolution verified and ticket closed by submitter.');
  END LOOP;

  -- --------------------------------------------------------------------------
  -- 4. SEED 9 SAMPLE SERVICE FEEDBACK ENTRIES
  -- --------------------------------------------------------------------------
  INSERT INTO public.feedback (user_id, submitter_name, service, rating, comment)
  VALUES
    (v_student_id, 'Aarav Sharma', 'Wi-Fi & IT', 4, 'Speeds in the main library improved noticeably after the router upgrade.'),
    (v_student_id, 'Aarav Sharma', 'Infrastructure', 4, 'Classroom projectors and water coolers are well maintained overall.'),
    (v_faculty_id, 'Prof. Ananya Kulkarni', 'Academics', 5, 'Timetable coordination and exam scheduling were very smooth this term.'),
    (v_student_id, 'Aarav Sharma', 'Hostel', 3, 'Hostel maintenance responds quickly, though morning hot water needs tuning.'),
    (v_student_id, 'Aarav Sharma', 'Canteen', 4, 'Hygiene and food quality are good; an extra billing counter would help.'),
    (v_student_id, 'Aarav Sharma', 'Transportation', 4, 'Morning shuttles are reliable; evening frequency could be increased.'),
    (v_faculty_id, 'Prof. Ananya Kulkarni', 'Safety', 5, 'Campus security staff are very responsive and helpful at all gates.'),
    (v_student_id, 'Aarav Sharma', 'Administration', 4, 'Document processing at Student Services is organized and courteous.'),
    (v_student_id, 'Aarav Sharma', 'General', 4, 'Campus common areas and lawns are kept clean throughout the week.');
END $$;
