import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Users, Plus, Trash2, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { campusVoiceApi, CAMPUS_DEPARTMENTS } from '../services/campusVoiceApi.js';
import { getFriendlyErrorMessage } from '../utils/errorMessages.js';

interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  dbRole: 'student' | 'faculty_staff' | 'department_coordinator' | 'admin';
  role: string;
  department: string | null;
  meta: string;
}

export const AdminUsersPage: React.FC = () => {
  const { showToast } = useCampusVoice();
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [draftRoles, setDraftRoles] = useState<Record<string, 'faculty_staff' | 'department_coordinator'>>({});
  const [draftDepts, setDraftDepts] = useState<Record<string, string>>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDept, setNewDept] = useState('Network Operations');
  const [isCreating, setIsCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const assignableDepartments = CAMPUS_DEPARTMENTS.filter((d) => d !== 'Unassigned');

  const loadUsers = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const list = (await campusVoiceApi.fetchAllProfiles()) as DirectoryUser[];
      const manageable = list.filter(
        (u) =>
          u.dbRole === 'faculty_staff' ||
          u.dbRole === 'department_coordinator'
      );
      setUsers(manageable);
      const rolesInit: Record<string, 'faculty_staff' | 'department_coordinator'> = {};
      const deptsInit: Record<string, string> = {};
      list.forEach((u) => {
        if (u.dbRole === 'faculty_staff' || u.dbRole === 'department_coordinator') {
          rolesInit[u.id] = u.dbRole;
          deptsInit[u.id] = u.department || assignableDepartments[0];
        }
      });
      setDraftRoles(rolesInit);
      setDraftDepts(deptsInit);
    } catch (err: unknown) {
      setLoadError(getFriendlyErrorMessage(err, 'load_data'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleUpdateRole = async (user: DirectoryUser) => {
    const nextRole = draftRoles[user.id] || 'faculty_staff';
    const nextDept =
      nextRole === 'department_coordinator'
        ? draftDepts[user.id] || assignableDepartments[0]
        : null;

    setSavingId(user.id);
    try {
      await campusVoiceApi.updateUserRoleAndDepartment(user, nextRole, nextDept);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? {
                ...u,
                dbRole: nextRole,
                role:
                  nextRole === 'department_coordinator'
                    ? 'Department Coordinator'
                    : 'Faculty/Staff',
                department: nextDept,
              }
            : u
        )
      );
      showToast(`Updated ${user.name}'s role and department.`);
    } catch (err: unknown) {
      showToast(getFriendlyErrorMessage(err, 'update_status'));
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateCoordinator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || newPassword.length < 8) {
      showToast('Please enter a name, valid email, and password (min 8 characters).');
      return;
    }
    setIsCreating(true);
    try {
      const created = (await campusVoiceApi.createCoordinatorAccount({
        fullName: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        department: newDept,
      })) as DirectoryUser;
      setUsers((prev) => [created, ...prev]);
      setDraftRoles((prev) => ({ ...prev, [created.id]: 'department_coordinator' }));
      setDraftDepts((prev) => ({ ...prev, [created.id]: newDept }));
      setShowAddModal(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      showToast(`Coordinator ${created.name} created.`);
    } catch (err: unknown) {
      showToast(getFriendlyErrorMessage(err, 'update_status'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteUser = async (user: DirectoryUser) => {
    setDeletingId(user.id);
    try {
      await campusVoiceApi.deleteUserAccount(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      showToast(`Removed ${user.name}.`);
    } catch (err: unknown) {
      showToast(getFriendlyErrorMessage(err, 'update_status'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppShell
      isAdminPortal
      portalLabel="College Administration"
      pageKicker="ACCESS GOVERNANCE"
      pageTitle="Users & Coordinator Assignments"
      rightSubtext="Assign Faculty/Staff members as Department Coordinators."
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <section className="glass-panel rounded-xl overflow-hidden">
          <div className="p-6 border-b border-[#E4E2EC] dark:border-[#262236] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-[#7C3AED]" strokeWidth={1.5} />
              <div>
                <h2 className="font-display text-[18px] font-bold tracking-[-0.03em] text-[#09070F] dark:text-white">
                  Registered Campus Directory
                </h2>
                <p className="text-[13px] text-[#524F63] dark:text-[#9A96AD]">
                  Promote Faculty / Staff to Department Coordinator and assign their department queue.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono tabular-nums text-[12px] text-[#524F63] dark:text-[#9A96AD]">
                {users.length} users
              </span>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="h-9 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Add Coordinator</span>
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-[13px] text-[#524F63] dark:text-[#9A96AD]">
              <Loader2 className="w-4 h-4 animate-spin text-[#7C3AED]" />
              <span>Loading user directory...</span>
            </div>
          ) : loadError ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-[13px] text-rose-600 dark:text-rose-300">{loadError}</p>
              <button
                type="button"
                onClick={loadUsers}
                className="h-9 px-4 rounded-xl border border-[#E4E2EC] dark:border-[#262236] text-[12px] font-medium hover:border-[#7C3AED]"
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E2EC] dark:border-[#262236] font-ui text-[11px] uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    <th className="py-3.5 px-6">Full Name</th>
                    <th className="py-3.5 px-6">College Email</th>
                    <th className="py-3.5 px-6">Role</th>
                    <th className="py-3.5 px-6">Assigned Department</th>
                    <th className="py-3.5 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2EC] dark:divide-[#262236] text-[13px]">
                  {users.map((u) => {
                    const isEligible =
                      u.dbRole === 'faculty_staff' ||
                      u.dbRole === 'department_coordinator';
                    const currentDraftRole = draftRoles[u.id] || 'faculty_staff';
                    const handleCreateCoordinator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || newPassword.length < 8) {
      showToast('Please enter a name, valid email, and password (min 8 characters).');
      return;
    }
    setIsCreating(true);
    try {
      const created = (await campusVoiceApi.createCoordinatorAccount({
        fullName: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        department: newDept,
      })) as DirectoryUser;
      setUsers((prev) => [created, ...prev]);
      setDraftRoles((prev) => ({ ...prev, [created.id]: 'department_coordinator' }));
      setDraftDepts((prev) => ({ ...prev, [created.id]: newDept }));
      setShowAddModal(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      showToast(`Coordinator ${created.name} created.`);
    } catch (err: unknown) {
      showToast(getFriendlyErrorMessage(err, 'update_status'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteUser = async (user: DirectoryUser) => {
    setDeletingId(user.id);
    try {
      await campusVoiceApi.deleteUserAccount(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      showToast(`Removed ${user.name}.`);
    } catch (err: unknown) {
      showToast(getFriendlyErrorMessage(err, 'update_status'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
                      <tr
                        key={u.id}
                        className="hover:bg-[#F7F6FA] dark:hover:bg-[#191624] transition-colors"
                      >
                        <td className="py-3.5 px-6 font-medium text-[#09070F] dark:text-white">
                          {u.name}
                        </td>
                        <td className="py-3.5 px-6 text-[#524F63] dark:text-[#9A96AD]">
                          {u.email}
                        </td>
                        <td className="py-3.5 px-6">
                          {isEligible ? (
                            <select
                              value={currentDraftRole}
                              onChange={(e) =>
                                setDraftRoles((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value as
                                    | 'faculty_staff'
                                    | 'department_coordinator',
                                }))
                              }
                              className="h-9 px-3 rounded-xl border border-[#E4E2EC] dark:border-[#262236] bg-white/60 dark:bg-white/[0.04] text-[12px] focus:outline-none focus:border-[#7C3AED]"
                            >
                              <option value="faculty_staff">Faculty / Staff</option>
                              <option value="department_coordinator">
                                Department Coordinator
                              </option>
                            </select>
                          ) : (
                            <span className="font-ui text-[12px] font-medium text-[#524F63] dark:text-[#9A96AD]">
                              {u.role}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-6">
                          {isEligible &&
                          currentDraftRole === 'department_coordinator' ? (
                            <select
                              value={draftDepts[u.id] || assignableDepartments[0]}
                              onChange={(e) =>
                                setDraftDepts((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value,
                                }))
                              }
                              className="h-9 px-3 rounded-xl border border-[#E4E2EC] dark:border-[#262236] bg-white/60 dark:bg-white/[0.04] text-[12px] focus:outline-none focus:border-[#7C3AED]"
                            >
                              {assignableDepartments.map((dept) => (
                                <option key={dept} value={dept}>
                                  {dept}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-[12px] text-[#524F63] dark:text-[#9A96AD]">
                              {u.department || '—'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          {isEligible ? (
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={savingId === u.id}
                                onClick={() => handleUpdateRole(u)}
                                className="h-9 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
                              >
                                {savingId === u.id && (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                )}
                                <span>Update Role</span>
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === u.id}
                                onClick={() => handleDeleteUser(u)}
                                aria-label={`Remove ${u.name}`}
                                className="h-9 px-3 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-[12px] font-medium inline-flex items-center gap-1 hover:bg-rose-500/10 transition-colors disabled:opacity-60"
                              >
                                {deletingId === u.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#524F63] dark:text-[#9A96AD]">
                              Managed
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Add Coordinator Modal via Portal */}
      {showAddModal &&
        createPortal(
          <div className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            <div className="w-full max-w-md glass-overlay rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E4E2EC] dark:border-[#262236] pb-3">
                <h3 className="font-display text-[18px] font-bold tracking-[-0.03em]">
                  Add Department Coordinator
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-8 h-8 rounded-lg border border-[#E4E2EC] dark:border-[#262236] inline-flex items-center justify-center hover:border-[#7C3AED]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateCoordinator} className="space-y-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Prof. Karthik Nair"
                    className="h-10 px-3 rounded-xl border border-[#E4E2EC] dark:border-[#262236] bg-white/55 dark:bg-white/[0.04] text-[13px] focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    College Email
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="coordinator@campus.edu"
                    className="h-10 px-3 rounded-xl border border-[#E4E2EC] dark:border-[#262236] bg-white/55 dark:bg-white/[0.04] text-[13px] focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    Temporary Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-10 px-3 rounded-xl border border-[#E4E2EC] dark:border-[#262236] bg-white/55 dark:bg-white/[0.04] text-[13px] focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#524F63] dark:text-[#9A96AD]">
                    Assigned Department
                  </label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="h-10 px-3 rounded-xl border border-[#E4E2EC] dark:border-[#262236] bg-white/55 dark:bg-white/[0.04] text-[13px] focus:outline-none focus:border-[#7C3AED]"
                  >
                    {assignableDepartments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="h-10 px-4 rounded-xl border border-[#E4E2EC] dark:border-[#262236] text-[13px] font-medium hover:border-[#7C3AED]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="h-10 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
                  >
                    {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Create Coordinator</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </AppShell>
  );
};
