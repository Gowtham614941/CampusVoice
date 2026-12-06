import React, { useState, useEffect } from 'react';
import { AppShell } from '../components/AppShell';
import { useCampusVoice, UserProfile } from '../context/CampusVoiceContext';
import { StatusPill, UrgencyBadge } from '../components/StatusPill';
import {
  User,
  Mail,
  Building2,
  ShieldCheck,
  KeyRound,
  Copy,
  Check,
  Save,
  Lock,
  EyeOff,
  FileText,
  Star,
  CheckCircle2,
  ArrowUpRight,
  LogOut,
  Database,
  GraduationCap,
  Phone,
  MapPin,
} from 'lucide-react';

type ProfileRole = UserProfile['role'];

const CAMPUS_DEPARTMENTS = [
  'Computer Science & Engineering',
  'Network Operations',
  'Electrical & Electronics Engineering',
  'Mechanical & Civil Engineering',
  'Hostel & Residential Administration',
  'Facilities & Maintenance',
  'Mess & Dining Committee',
  'Central Library & Learning Commons',
  'Academic Affairs & Registrar',
  'Campus Security & Safety',
];

export const UserProfilePage: React.FC = () => {
  const {
    currentUser,
    myComplaints,
    feedbackList,
    updateUserProfile,
    loginWithRole,
    logout,
    navigate,
    showToast,
  } = useCampusVoice();

  const [fullName, setFullName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [role, setRole] = useState<ProfileRole>(currentUser.role);
  const [department, setDepartment] = useState(
    currentUser.department || 'Computer Science & Engineering'
  );
  const [meta, setMeta] = useState(
    currentUser.meta || 'B.Tech CSE • Year 3 • Roll #CV-2026-089'
  );
  const [campusBuilding, setCampusBuilding] = useState('North Academic Block & Hostel B');
  const [contactPhone, setContactPhone] = useState('+91 98765 43210');

  // Privacy & Notification Vault toggles
  const [defaultAnonymous, setDefaultAnonymous] = useState(false);
  const [strictRlsMasking, setStrictRlsMasking] = useState(true);
  const [slaAlerts, setSlaAlerts] = useState(true);
  const [emailDigests, setEmailDigests] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [activeLedgerTab, setActiveLedgerTab] = useState<'complaints' | 'feedback'>('complaints');

  useEffect(() => {
    setFullName(currentUser.name);
    setEmail(currentUser.email);
    setRole(currentUser.role);
    if (currentUser.department) setDepartment(currentUser.department);
    if (currentUser.meta) setMeta(currentUser.meta);
  }, [currentUser]);

  // Derived metrics for current user
  const anonymousCount = myComplaints.filter((c) => c.isAnonymous).length;
  const resolvedCount = myComplaints.filter(
    (c) => c.status === 'Resolved' || c.status === 'Closed'
  ).length;
  const myFeedback = feedbackList.filter(
    (f) => f.userId === currentUser.id || f.submitterName === currentUser.name
  );
  const avgFeedbackRating =
    myFeedback.length > 0
      ? (myFeedback.reduce((acc, item) => acc + item.rating, 0) / myFeedback.length).toFixed(1)
      : '—';

  const initials = currentUser.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleCopyId = () => {
    navigator.clipboard.writeText(currentUser.id);
    setCopiedId(true);
    showToast('PostgreSQL Profile UUID copied to clipboard.');
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('Full name cannot be empty.');
      return;
    }
    setIsSaving(true);
    try {
      await updateUserProfile({
        name: fullName.trim(),
        email: email.trim(),
        role,
        department,
        meta: meta.trim(),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const roleDescriptions: Record<
    ProfileRole,
    { badge: string; clearance: string; permissions: string[] }
  > = {
    Student: {
      badge: 'Student Account',
      clearance: 'Level 1 • Standard Campus Reporter',
      permissions: [
        'Submit named or zero-trace anonymous campus complaints with photo evidence',
        'Real-time status tracking & SLA timeline monitoring for personal tickets',
        'Verify & close resolved tickets or reject and reopen unsatisfactory fixes',
        'Submit structured 1–5 star campus facility ratings and suggestions',
      ],
    },
    'Faculty/Staff': {
      badge: 'Faculty / Staff Account',
      clearance: 'Level 2 • Academic & Operational Reporter',
      permissions: [
        'Submit academic, lab, or facility grievances under Faculty/Staff priority',
        'Track personal complaint resolution timelines and department assignments',
        'Verify completed maintenance work and close or reopen tickets',
        'Provide structured institutional feedback across campus services',
      ],
    },
    'Department Coordinator': {
      badge: 'Department Coordinator',
      clearance: 'Level 3 • Department-Scoped Triage Access',
      permissions: [
        'Access department-scoped queue in the Admin Triage Console',
        'Update ticket statuses (In Review, In Progress, Resolved) for assigned department',
        'Post official resolution remarks and completion updates',
        'Zero visibility into student identity on anonymous tickets (enforced via PostgreSQL RLS)',
      ],
    },
    'College Admin': {
      badge: 'College Administrator',
      clearance: 'Level 4 • Full Institutional Triage & Governance',
      permissions: [
        'Full campus-wide complaint triage and cross-department routing authority',
        'Assign and reassign tickets across all campus departments and coordinators',
        'Monitor campus-wide SLA compliance, category bottlenecks, and sentiment metrics',
        'Anonymous submitter identity remains masked by default under institutional RLS policy',
      ],
    },
  };

  const currentRoleInfo = roleDescriptions[currentUser.role] || roleDescriptions.Student;

  const roleSwitchButtons: {
    key: 'student' | 'staff' | 'coordinator' | 'admin';
    label: string;
    roleValue: ProfileRole;
  }[] = [
    { key: 'student', label: 'Student', roleValue: 'Student' },
    { key: 'staff', label: 'Faculty/Staff', roleValue: 'Faculty/Staff' },
    { key: 'coordinator', label: 'Coordinator', roleValue: 'Department Coordinator' },
    { key: 'admin', label: 'Admin', roleValue: 'College Admin' },
  ];

  return (
    <AppShell
      pageTitle="User Profile & Account Governance"
      pageKicker="IDENTITY, RLS PRIVACY VAULT & ACTIVITY LEDGER"
    >
      <div className="space-y-8">
        {/* 1. SWISS PROFILE IDENTITY HEADER CARD */}
        <section className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] overflow-hidden">
          <div className="h-1.5 bg-[#7C3AED]" />
          <div className="p-6 md:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              {/* Monogram Avatar */}
              <div className="w-20 h-20 bg-[#7C3AED] text-white flex items-center justify-center font-bold text-2xl tracking-tight shrink-0 border border-[#E4E2EC] dark:border-[#262236]">
                {initials}
              </div>

              {/* Primary Identity Details */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-2xl font-bold tracking-tight text-[#09070F] dark:text-white">
                    {currentUser.name}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-[#F3EEFF] dark:bg-[#251D3D] text-[#7C3AED] dark:text-[#A78BFA] border border-[#7C3AED]/30">
                    <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {currentRoleInfo.badge}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono text-[#16A34A] dark:text-[#4ADE80] bg-[#DCFCE7]/60 dark:bg-[#14532D]/40 border border-[#16A34A]/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] dark:bg-[#4ADE80]" />
                    Supabase RLS Active
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#524F63] dark:text-[#9A96AD]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" strokeWidth={1.5} />
                    {currentUser.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Building2
                      className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]"
                      strokeWidth={1.5}
                    />
                    {currentUser.department || department}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap
                      className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]"
                      strokeWidth={1.5}
                    />
                    {meta}
                  </span>
                </div>

                {/* UUID Pill + Copy */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-xs font-mono text-[#524F63] dark:text-[#9A96AD]">
                    <Database className="w-3.5 h-3.5 text-[#7C3AED]" strokeWidth={1.5} />
                    <span>UID: {currentUser.id}</span>
                    <button
                      type="button"
                      onClick={handleCopyId}
                      className="ml-1 text-[#09070F] dark:text-white hover:text-[#7C3AED] dark:hover:text-[#A78BFA] transition-colors"
                      title="Copy PostgreSQL UUID"
                    >
                      {copiedId ? (
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" strokeWidth={1.5} />
                      ) : (
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                  <span className="text-xs font-mono text-[#524F63] dark:text-[#9A96AD]">
                    {currentRoleInfo.clearance}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Actions: Role Mode Switcher & Sign Out */}
            <div className="flex flex-col sm:items-end justify-between gap-3 border-t lg:border-t-0 pt-4 lg:pt-0 border-[#E4E2EC] dark:border-[#262236]">
              <div className="flex flex-col sm:items-end gap-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                  Switch Active RBAC Profile
                </span>
                <div className="inline-flex items-center bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] p-0.5">
                  {roleSwitchButtons.map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => {
                        loginWithRole(btn.key);
                        navigate('profile');
                      }}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                        currentUser.role === btn.roleValue
                          ? 'bg-[#7C3AED] text-white font-semibold'
                          : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('submit-complaint')}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#F7F6FA] dark:bg-[#09070F] text-[#09070F] dark:text-white border border-[#E4E2EC] dark:border-[#262236] hover:border-[#7C3AED] transition-colors"
                >
                  + File New Complaint
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#DC2626] dark:text-[#F87171] bg-[#FEE2E2]/60 dark:bg-[#7F1D1D]/20 border border-[#DC2626]/30 hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/40 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. PERSONAL IMPACT & GOVERNANCE KPI STRIP (4-COLUMN SWISS GRID) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              <span>Total Tickets Filed</span>
              <FileText className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#09070F] dark:text-white">
                {myComplaints.length}
              </span>
              <span className="text-xs font-mono text-[#524F63] dark:text-[#9A96AD]">
                PostgreSQL Records
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              <span>Anonymous Reports</span>
              <EyeOff className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#7C3AED] dark:text-[#A78BFA]">
                {anonymousCount}
              </span>
              <span className="text-xs font-mono text-[#16A34A] dark:text-[#4ADE80]">
                100% RLS Masked
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              <span>Resolved & Verified</span>
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" strokeWidth={1.5} />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#16A34A] dark:text-[#4ADE80]">
                {resolvedCount}
              </span>
              <span className="text-xs font-mono text-[#524F63] dark:text-[#9A96AD]">
                {myComplaints.length > 0
                  ? `${Math.round((resolvedCount / myComplaints.length) * 100)}% closure rate`
                  : 'No active tickets'}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
              <span>Campus Ratings Shared</span>
              <Star className="w-4 h-4 text-[#D97706]" strokeWidth={1.5} />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#09070F] dark:text-white">
                {myFeedback.length}
              </span>
              <span className="text-xs font-mono text-[#D97706] dark:text-[#FBBF24]">
                Avg: {avgFeedbackRating} / 5.0 ★
              </span>
            </div>
          </div>
        </section>

        {/* 3. ASYMMETRIC 12-COLUMN SWISS GRID: PROFILE FORM (7 COLS) + RLS PRIVACY VAULT (5 COLS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 7 COLUMNS: Personal & Institutional Profile Editor + RBAC Matrix */}
          <div className="lg:col-span-7 space-y-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between bg-[#F7F6FA] dark:bg-[#09070F]">
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#09070F] dark:text-white">
                    Personal & Academic Directory Record
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#524F63] dark:text-[#9A96AD]">
                  public.profiles
                </span>
              </div>

              <div className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mb-2">
                      Full Legal / Display Name
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute left-3.5 top-1/2 -translate-y-1/2"
                        strokeWidth={1.5}
                      />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mb-2">
                      Institutional Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute left-3.5 top-1/2 -translate-y-1/2"
                        strokeWidth={1.5}
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                        placeholder="you@campus.edu"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mb-2">
                      Primary Campus Role (RBAC)
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as ProfileRole)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                    >
                      <option value="Student">Student</option>
                      <option value="Faculty/Staff">Faculty / Staff</option>
                      <option value="Department Coordinator">Department Coordinator</option>
                      <option value="College Admin">College Administrator</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mb-2">
                      Assigned Department / Academic Unit
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                    >
                      {CAMPUS_DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mb-2">
                    Enrollment / Designation & Roll Metadata
                  </label>
                  <div className="relative">
                    <GraduationCap
                      className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute left-3.5 top-1/2 -translate-y-1/2"
                      strokeWidth={1.5}
                    />
                    <input
                      type="text"
                      value={meta}
                      onChange={(e) => setMeta(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                      placeholder="e.g., B.Tech CSE • Year 3 • Roll #CV-2026-089"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mb-2">
                      Primary Campus Building / Hostel
                    </label>
                    <div className="relative">
                      <MapPin
                        className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute left-3.5 top-1/2 -translate-y-1/2"
                        strokeWidth={1.5}
                      />
                      <input
                        type="text"
                        value={campusBuilding}
                        onChange={(e) => setCampusBuilding(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] mb-2">
                      Emergency / SMS Alert Contact
                    </label>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute left-3.5 top-1/2 -translate-y-1/2"
                        strokeWidth={1.5}
                      />
                      <input
                        type="text"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#09070F] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-xs text-[#524F63] dark:text-[#9A96AD]">
                  Changes sync directly to Supabase PostgreSQL{' '}
                  <code className="font-mono text-[#7C3AED] dark:text-[#A78BFA]">
                    public.profiles
                  </code>
                </span>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" strokeWidth={1.5} />
                  {isSaving ? 'Syncing to PostgreSQL...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>

            {/* Role Permissions & RBAC Matrix Card */}
            <div className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between bg-[#F7F6FA] dark:bg-[#09070F]">
                <div className="flex items-center gap-2.5">
                  <KeyRound className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#09070F] dark:text-white">
                    Role-Based Access Control (RBAC) Capabilities
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#7C3AED] dark:text-[#A78BFA]">
                  {currentRoleInfo.badge}
                </span>
              </div>

              <div className="p-6 space-y-3">
                {currentRoleInfo.permissions.map((perm, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3 bg-[#F7F6FA] dark:bg-[#09070F] border border-[#E4E2EC] dark:border-[#262236]"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#16A34A] dark:text-[#4ADE80] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <span className="text-sm text-[#09070F] dark:text-white">{perm}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLUMNS: PostgreSQL RLS Privacy & Anonymity Vault + Session Audit */}
          <div className="lg:col-span-5 space-y-6">
            {/* Sharp 2px Electric Violet Callout Card */}
            <div className="bg-[#F3EEFF]/60 dark:bg-[#19132B] border-2 border-[#7C3AED] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#7C3AED]/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" strokeWidth={1.5} />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#09070F] dark:text-white">
                    PostgreSQL RLS Privacy Vault
                  </h3>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-[#7C3AED] text-white">
                  Zero-Trace
                </span>
              </div>

              <div className="p-6 space-y-5">
                <p className="text-xs leading-relaxed text-[#524F63] dark:text-[#9A96AD]">
                  When you enable Anonymous Reporting on a ticket, your{' '}
                  <code className="font-mono text-[#7C3AED] dark:text-[#A78BFA]">user_id</code> and
                  personal identity are cryptographically masked from Department Coordinators and
                  standard Admin views while preserving your ability to track status updates.
                </p>

                {/* Toggle 1 */}
                <div className="flex items-start justify-between gap-4 pt-2 border-t border-[#7C3AED]/20">
                  <div>
                    <div className="text-sm font-semibold text-[#09070F] dark:text-white">
                      Default to Anonymous Reporting
                    </div>
                    <div className="text-xs text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                      Pre-select the Zero-Trace Anonymity toggle whenever you open the Submit
                      Complaint form.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDefaultAnonymous(!defaultAnonymous);
                      showToast(
                        !defaultAnonymous
                          ? 'Default Anonymous Reporting enabled.'
                          : 'Default Anonymous Reporting disabled.'
                      );
                    }}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      defaultAnonymous ? 'bg-[#7C3AED]' : 'bg-[#D4D0E0] dark:bg-[#262236]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        defaultAnonymous ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 2 */}
                <div className="flex items-start justify-between gap-4 pt-3 border-t border-[#7C3AED]/20">
                  <div>
                    <div className="text-sm font-semibold text-[#09070F] dark:text-white">
                      Strict Coordinator Identity Masking
                    </div>
                    <div className="text-xs text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                      Strip name, email, and roll metadata from department-level resolution queues.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStrictRlsMasking(!strictRlsMasking);
                      showToast('RLS Coordinator Masking preference updated.');
                    }}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      strictRlsMasking ? 'bg-[#7C3AED]' : 'bg-[#D4D0E0] dark:bg-[#262236]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        strictRlsMasking ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 3 */}
                <div className="flex items-start justify-between gap-4 pt-3 border-t border-[#7C3AED]/20">
                  <div>
                    <div className="text-sm font-semibold text-[#09070F] dark:text-white">
                      Real-Time Status & SLA Alerts
                    </div>
                    <div className="text-xs text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                      Receive instant in-app notifications when a department posts remarks or
                      resolves your ticket.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSlaAlerts(!slaAlerts);
                      showToast('Real-time notification preference saved.');
                    }}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      slaAlerts ? 'bg-[#7C3AED]' : 'bg-[#D4D0E0] dark:bg-[#262236]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        slaAlerts ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 4 */}
                <div className="flex items-start justify-between gap-4 pt-3 border-t border-[#7C3AED]/20">
                  <div>
                    <div className="text-sm font-semibold text-[#09070F] dark:text-white">
                      Weekly Resolution Digest Emails
                    </div>
                    <div className="text-xs text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                      Receive a weekly summary of campus grievance resolution metrics at{' '}
                      <span className="font-mono">{currentUser.email}</span>.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailDigests(!emailDigests);
                      showToast('Weekly digest email preference updated.');
                    }}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      emailDigests ? 'bg-[#7C3AED]' : 'bg-[#D4D0E0] dark:bg-[#262236]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        emailDigests ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Database & Security Telemetry Card */}
            <div className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between bg-[#F7F6FA] dark:bg-[#09070F]">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#7C3AED]" strokeWidth={1.5} />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#09070F] dark:text-white">
                    Supabase Session & Security Ledger
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#16A34A] dark:text-[#4ADE80]">
                  TLS 1.3 Encrypted
                </span>
              </div>

              <div className="p-6 space-y-3 text-xs font-mono">
                <div className="flex items-center justify-between py-2 border-b border-[#E4E2EC] dark:border-[#262236]">
                  <span className="text-[#524F63] dark:text-[#9A96AD]">POSTGRES INSTANCE</span>
                  <span className="text-[#09070F] dark:text-white">
                    ydswwrpbdzrdwxkzefas.supabase.co
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#E4E2EC] dark:border-[#262236]">
                  <span className="text-[#524F63] dark:text-[#9A96AD]">AUTH PROVIDER</span>
                  <span className="text-[#09070F] dark:text-white">
                    Supabase Auth (JWT + RLS)
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#E4E2EC] dark:border-[#262236]">
                  <span className="text-[#524F63] dark:text-[#9A96AD]">STORAGE BUCKET</span>
                  <span className="text-[#09070F] dark:text-white">
                    complaint-attachments (2MB max)
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-[#524F63] dark:text-[#9A96AD]">ACCOUNT STATUS</span>
                  <span className="text-[#16A34A] dark:text-[#4ADE80] font-semibold">
                    VERIFIED INSTITUTIONAL MEMBER
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. PERSONAL SUBMISSION & FEEDBACK LEDGER */}
        <section className="bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E2EC] dark:border-[#262236] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#F7F6FA] dark:bg-[#09070F]">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#09070F] dark:text-white">
                Personal Submission & Feedback Activity Ledger
              </h3>
              <p className="text-xs text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                Complete audit history of your filed campus complaints and service ratings
              </p>
            </div>

            <div className="inline-flex items-center bg-white dark:bg-[#13111C] border border-[#E4E2EC] dark:border-[#262236] p-0.5">
              <button
                type="button"
                onClick={() => setActiveLedgerTab('complaints')}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeLedgerTab === 'complaints'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                }`}
              >
                Filed Complaints ({myComplaints.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveLedgerTab('feedback')}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeLedgerTab === 'feedback'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#524F63] dark:text-[#9A96AD] hover:text-[#09070F] dark:hover:text-white'
                }`}
              >
                Campus Ratings ({myFeedback.length})
              </button>
            </div>
          </div>

          {activeLedgerTab === 'complaints' ? (
            myComplaints.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-[#524F63] dark:text-[#9A96AD]">
                  You have not filed any campus complaints under this profile yet.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('submit-complaint')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] transition-colors"
                >
                  Submit Your First Complaint
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E2EC] dark:border-[#262236] text-[11px] font-mono uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD] bg-[#F7F6FA]/50 dark:bg-[#09070F]/40">
                      <th className="py-3 px-6">Ticket ID</th>
                      <th className="py-3 px-4">Title & Location</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Privacy Mode</th>
                      <th className="py-3 px-4">Urgency</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E2EC] dark:divide-[#262236] text-sm">
                    {myComplaints.map((ticket) => (
                      <tr
                        key={ticket.id}
                        className="hover:bg-[#F7F6FA] dark:hover:bg-[#09070F]/60 transition-colors"
                      >
                        <td className="py-3.5 px-6 font-mono font-semibold text-xs text-[#7C3AED] dark:text-[#A78BFA] tabular-nums">
                          {ticket.ticketId}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#09070F] dark:text-white">
                            {ticket.title}
                          </div>
                          <div className="text-xs text-[#524F63] dark:text-[#9A96AD]">
                            {ticket.location} • {ticket.createdAt}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-[#524F63] dark:text-[#9A96AD]">
                          {ticket.category}
                        </td>
                        <td className="py-3.5 px-4">
                          {ticket.isAnonymous ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono bg-[#F3EEFF] dark:bg-[#251D3D] text-[#7C3AED] dark:text-[#A78BFA]">
                              <EyeOff className="w-3 h-3" strokeWidth={1.5} />
                              Anonymous (RLS)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono bg-[#F7F6FA] dark:bg-[#09070F] text-[#524F63] dark:text-[#9A96AD] border border-[#E4E2EC] dark:border-[#262236]">
                              Named Report
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <UrgencyBadge urgency={ticket.urgency} />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusPill status={ticket.status} />
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => navigate('my-complaints', ticket.ticketId)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] dark:text-[#A78BFA] hover:underline"
                          >
                            Inspect Timeline
                            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : myFeedback.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#524F63] dark:text-[#9A96AD]">
                No campus facility ratings submitted yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('feedback')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] transition-colors"
              >
                Share Campus Feedback
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E4E2EC] dark:divide-[#262236]">
              {myFeedback.map((fb) => (
                <div
                  key={fb.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-[#F7F6FA] dark:hover:bg-[#09070F]/60 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono font-semibold text-[#7C3AED] dark:text-[#A78BFA]">
                        {fb.id}
                      </span>
                      <span className="text-sm font-bold text-[#09070F] dark:text-white">
                        {fb.service}
                      </span>
                      <span className="text-xs text-[#524F63] dark:text-[#9A96AD]">
                        • {fb.createdAt}
                      </span>
                    </div>
                    <p className="text-sm text-[#524F63] dark:text-[#9A96AD]">{fb.comment}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 font-mono text-sm font-bold text-[#D97706] dark:text-[#FBBF24]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < fb.rating
                            ? 'fill-[#D97706] text-[#D97706] dark:fill-[#FBBF24] dark:text-[#FBBF24]'
                            : 'text-[#E4E2EC] dark:text-[#262236]'
                        }`}
                      />
                    ))}
                    <span className="ml-1.5">{fb.rating}.0</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
};
