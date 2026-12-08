import React, { useEffect, useState } from 'react';
import { Lock, Check } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { supabase } from '../services/supabaseClient.js';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getDisplayRole(role: string): string {
  if (role === 'College Admin') return 'College Administrator';
  if (role === 'Faculty/Staff') return 'Faculty / Staff';
  return role;
}

export const UserProfilePage: React.FC = () => {
  const {
    currentUser,
    updateUserProfile,
    resetPassword,
    logout,
    showToast,
  } = useCampusVoice();

  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [metaId, setMetaId] = useState(currentUser?.meta || '');
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isChangingEmail, setIsChangingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    setFullName(currentUser.name);
    setDepartment(currentUser.department || '');
    setMetaId(currentUser.meta || '');
  }, [currentUser]);

  if (!currentUser) return null;

  const isCoordinator = currentUser.dbRole === 'department_coordinator';
  const initials = getInitials(currentUser.name);
  const roleLabel = getDisplayRole(currentUser.role);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setIsSaving(true);
    setSavedNotice(false);
    const ok = await updateUserProfile({
      name: fullName.trim(),
      department: isCoordinator ? currentUser.department : department.trim() || null,
      meta: metaId.trim(),
    });
    setIsSaving(false);
    if (ok) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    }
  };

  const handleResetPassword = async () => {
    setIsResetting(true);
    const res = await resetPassword(currentUser.email);
    setIsResetting(false);
    if (res.error) {
      showToast('Unable to send password reset link. Please try again.');
    } else {
      showToast('Password reset link sent to your college email.');
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailNotice(null);
    const trimmed = newEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setEmailError('Please enter a valid college email address.');
      return;
    }
    if (trimmed.toLowerCase() === currentUser.email.toLowerCase()) {
      setEmailError('Please enter a different email address than your current one.');
      return;
    }
    setIsUpdatingEmail(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: trimmed });
      if (error) {
        setEmailError('Unable to initiate email change. Please try again.');
      } else {
        setEmailNotice(
          'Verification links have been sent to your current and new email addresses. Confirm both to complete the update.'
        );
        setIsChangingEmail(false);
        setNewEmail('');
      }
    } catch {
      setEmailError('Unable to initiate email change. Please try again.');
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  return (
    <AppShell
      portalLabel="Account"
      pageKicker="IDENTITY & ACCOUNT SETTINGS"
      pageTitle="Profile"
      rightSubtext="Manage your personal details, academic information, and session security."
    >
      <div className="max-w-3xl mx-auto space-y-8">
        {/* 1. Top Identity Header */}
        <section className="glass-panel rounded-xl p-7 flex items-center gap-5">
          <div className="w-14 h-14 rounded-xl bg-[#7C3AED]/10 text-[#7C3AED] border border-[#7C3AED]/25 flex items-center justify-center text-[18px] font-bold tracking-tight shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-[20px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white truncate">
              {currentUser.name}
            </h2>
            <p className="text-[14px] text-[#524F63] dark:text-[#9A96AD] truncate mt-0.5">
              {currentUser.email}
            </p>
            <p className="text-[12px] font-medium text-[#7C3AED] mt-1">
              {roleLabel}
            </p>
          </div>
        </section>

        {/* 2. Personal & Campus Information */}
        <section className="glass-panel rounded-xl p-7">
          <div className="pb-4 mb-6 border-b border-[#E4E2EC] dark:border-[#262236]">
            <h3 className="font-display text-[16px] font-semibold tracking-[-0.03em] text-[#09070F] dark:text-white">
              Account Details
            </h3>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Full Name */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="profile-full-name"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                >
                  Full Name
                </label>
                <input
                  id="profile-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 px-3 border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] text-[14px] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              {/* College Email (Read-only) */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="profile-email"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                >
                  College Email
                </label>
                <div className="relative">
                  <input
                    id="profile-email"
                    type="email"
                    readOnly
                    value={currentUser.email}
                    className="h-10 w-full pl-3 pr-9 border border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#13111C]/60 text-[14px] text-[#524F63] dark:text-[#9A96AD] cursor-not-allowed focus:outline-none"
                  />
                  <Lock
                    className="w-4 h-4 text-[#524F63] dark:text-[#9A96AD] absolute right-3 top-1/2 -translate-y-1/2"
                    strokeWidth={1.5}
                  />
                </div>
              </div>

              {/* Role (Read-only) */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="profile-role"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                >
                  Role
                </label>
                <input
                  id="profile-role"
                  type="text"
                  readOnly
                  value={roleLabel}
                  className="h-10 px-3 border border-[#E4E2EC] dark:border-[#262236] bg-[#F7F6FA] dark:bg-[#13111C]/60 text-[14px] text-[#524F63] dark:text-[#9A96AD] cursor-not-allowed focus:outline-none"
                />
              </div>

              {/* Department / Academic Branch */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="profile-department"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                >
                  Department / Academic Branch
                </label>
                <input
                  id="profile-department"
                  type="text"
                  readOnly={isCoordinator}
                  placeholder="e.g. Computer Science & Engineering"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={`h-10 px-3 border border-[#E4E2EC] dark:border-[#262236] text-[14px] focus:outline-none ${
                    isCoordinator
                      ? 'bg-[#F7F6FA] dark:bg-[#13111C]/60 text-[#524F63] dark:text-[#9A96AD] cursor-not-allowed'
                      : 'bg-white dark:bg-[#13111C] text-[#09070F] dark:text-white focus:border-[#7C3AED]'
                  }`}
                />
              </div>

              {/* Roll Number / Staff ID */}
              <div className="flex flex-col gap-2 md:col-span-2">
                <label
                  htmlFor="profile-meta-id"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]"
                >
                  Roll Number / Staff ID
                </label>
                <input
                  id="profile-meta-id"
                  type="text"
                  placeholder="e.g. B.Tech CSE • Year 3 • Roll #CV-2026-089"
                  value={metaId}
                  onChange={(e) => setMetaId(e.target.value)}
                  className="h-10 px-3 border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] text-[14px] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#E4E2EC] dark:border-[#262236] flex items-center justify-end gap-4">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#7C3AED]">
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  Profile updated
                </span>
              )}
              <button
                type="submit"
                disabled={isSaving}
                className="h-10 px-5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[13px] font-semibold transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        {/* 3. Security & Session Management */}
        <section className="glass-panel rounded-xl p-7">
          <div className="pb-4 border-b border-[#E4E2EC] dark:border-[#262236]">
            <h3 className="font-display text-[16px] font-semibold tracking-[-0.03em] text-[#09070F] dark:text-white">
              Security &amp; Session
            </h3>
          </div>

          <div className="divide-y divide-[#E4E2EC] dark:divide-[#262236]">
            {/* Row 1: Email Address */}
            <div className="py-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-[#09070F] dark:text-white">
                    Email Address
                  </p>
                  <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD] mt-0.5 truncate">
                    {currentUser.email}
                  </p>
                </div>
                {!isChangingEmail && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingEmail(true);
                      setEmailError(null);
                      setEmailNotice(null);
                    }}
                    className="h-9 px-4 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium text-[#09070F] dark:text-white hover:border-[#7C3AED] hover:text-[#7C3AED] hover:bg-[#7C3AED]/8 transition-all duration-150 ease-out shrink-0"
                  >
                    Change Email
                  </button>
                )}
              </div>

              {isChangingEmail && (
                <form
                  onSubmit={handleChangeEmail}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1"
                >
                  <input
                    type="email"
                    required
                    placeholder="Enter new college email address"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="h-10 flex-1 px-3 border border-[#E4E2EC] dark:border-[#262236] bg-white dark:bg-[#13111C] text-[14px] text-[#09070F] dark:text-white focus:outline-none focus:border-[#7C3AED]"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="submit"
                      disabled={isUpdatingEmail}
                      className="h-10 px-4 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[13px] font-semibold transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
                    >
                      {isUpdatingEmail ? 'Sending...' : 'Send Verification'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsChangingEmail(false);
                        setNewEmail('');
                        setEmailError(null);
                      }}
                      className="h-10 px-4 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium text-[#09070F] dark:text-white hover:border-[#7C3AED] hover:text-[#7C3AED] hover:bg-[#7C3AED]/8 transition-all duration-150 ease-out"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {emailError && (
                <p role="alert" className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
                  {emailError}
                </p>
              )}
              {emailNotice && (
                <p role="status" className="text-[12px] font-medium text-[#7C3AED]">
                  {emailNotice}
                </p>
              )}
            </div>

            {/* Row 2: Email Notifications */}
            <div className="py-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[#09070F] dark:text-white">
                  Email Notifications
                </p>
                <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                  Receive email alerts when your ticket is assigned, replied to, or resolved
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={currentUser.emailAlertsEnabled ?? true}
                aria-label="Toggle Email Notifications"
                onClick={() =>
                  updateUserProfile({
                    emailAlertsEnabled: !(currentUser.emailAlertsEnabled ?? true),
                  })
                }
                className={`relative inline-flex w-11 h-6 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                  currentUser.emailAlertsEnabled ?? true
                    ? 'bg-[#7C3AED]'
                    : 'bg-[#D4D0E0] dark:bg-[#262236]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-out ${
                    currentUser.emailAlertsEnabled ?? true
                      ? 'translate-x-5'
                      : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Row 3: Password */}
            <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[#09070F] dark:text-white">
                  Password
                </p>
                <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                  Send a secure password reset link to your college email
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={isResetting}
                className="h-9 px-4 rounded-lg border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium text-[#09070F] dark:text-white hover:border-[#7C3AED] hover:text-[#7C3AED] hover:bg-[#7C3AED]/8 transition-all duration-150 ease-out shrink-0 disabled:opacity-60"
              >
                {isResetting ? 'Sending...' : 'Reset Password'}
              </button>
            </div>

            {/* Row 2: Sign Out */}
            <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[#09070F] dark:text-white">
                  Sign Out
                </p>
                <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD] mt-0.5">
                  End your current session on this device
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="h-9 px-4 rounded-lg border border-rose-500/40 text-[13px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-all duration-150 ease-out shrink-0"
              >
                Log Out
              </button>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
