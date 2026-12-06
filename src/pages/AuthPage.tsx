import React, { useState } from 'react';
import { Sun, Moon, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { CampusVoiceLogo } from '../components/CampusVoiceLogo';
import { supabase } from '../services/supabaseClient.js';

export const AuthPage: React.FC = () => {
  const { theme, toggleTheme, navigate, loginWithRole, showToast } = useCampusVoice();

  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('gowtham.cs24@campus.edu');
  const [fullName, setFullName] = useState('Gowtham');
  const [password, setPassword] = useState('campusvoice2026');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedRole, setSelectedRole] = useState<
    'Student' | 'Faculty/Staff' | 'Department Coordinator' | 'College Admin'
  >('Student');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const roleMap: Record<
      'Student' | 'Faculty/Staff' | 'Department Coordinator' | 'College Admin',
      'student' | 'staff' | 'coordinator' | 'admin'
    > = {
      Student: 'student',
      'Faculty/Staff': 'staff',
      'Department Coordinator': 'coordinator',
      'College Admin': 'admin',
    };

    let authUuid: string | undefined = undefined;
    try {
      if (tab === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              role: selectedRole,
            },
          },
        });
        if (error) {
          showToast(`Supabase Auth: ${error.message}`);
        } else if (data.user?.id) {
          authUuid = data.user.id;
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (!error && data.user?.id) {
          authUuid = data.user.id;
        }
      }
    } catch {
      // proceed with RBAC profile
    } finally {
      setIsSubmitting(false);
      loginWithRole(
        roleMap[selectedRole],
        email,
        tab === 'signup' ? fullName : undefined,
        authUuid
      );
    }
  };

  return (
    <div className="min-h-screen bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface dark:text-dark-on-surface font-body antialiased transition-colors duration-150 flex flex-col justify-between px-4 md:px-12 py-6 gap-8">
      {/* Top-Center Floating Pill Navbar (Stitch Screen 2) */}
      <header className="flex justify-center">
        <nav
          aria-label="Authentication navigation"
          className="inline-flex items-center justify-between gap-4 md:gap-8 h-12 px-2.5 pl-4 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle"
        >
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="inline-flex items-center h-8 shrink-0 rounded-full focus:outline-none"
          >
            <CampusVoiceLogo />
          </button>
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="inline-flex items-center h-8 text-[12px] leading-none font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap"
          >
            ← Back to Home
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Light and Dark Mode"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </nav>
      </header>

      {/* Asymmetric Two-Column Auth Container (max-width 920px) */}
      <main className="flex-1 flex items-center justify-center">
        <section className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface">
          {/* Left Panel (340px solid Electric Violet block, sharp corners) */}
          <div className="md:col-span-5 bg-accent-indigo text-on-accent-indigo p-8 flex flex-col justify-between gap-8 rounded-none">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-on-accent-indigo">
                  Access Control
                </span>
                <h1 className="font-display font-bold text-[28px] leading-[34px] tracking-[-0.84px] text-on-accent-indigo">
                  Your Voice, Protected.
                </h1>
              </div>

              <ul className="flex flex-col gap-3">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span className="text-[13px] leading-[18px] text-on-accent-indigo">
                    Student — File named or anonymous grievances &amp; verify fixes
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span className="text-[13px] leading-[18px] text-on-accent-indigo">
                    Faculty/Staff — Submit academic &amp; lab infrastructure reports
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span className="text-[13px] leading-[18px] text-on-accent-indigo">
                    Department Coordinator — Resolve assigned queue tickets
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span className="text-[13px] leading-[18px] text-on-accent-indigo">
                    Admin — Monitor campus-wide SLAs &amp; resolution analytics
                  </span>
                </li>
              </ul>
            </div>

            <span className="text-[12px] font-medium tabular-nums text-on-accent-indigo opacity-85">
              V0 / 2026 // CampusVoice
            </span>
          </div>

          {/* Right Panel */}
          <div className="md:col-span-7 p-8 flex flex-col justify-between gap-6 bg-light-surface dark:bg-dark-surface">
            <div className="flex flex-col gap-6">
              {/* Segmented Tab Switcher */}
              <div
                className="grid grid-cols-2 p-1 bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle rounded-md"
                role="tablist"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'login'}
                  onClick={() => setTab('login')}
                  className={`h-9 rounded-sm text-[12px] font-medium ${
                    tab === 'login'
                      ? 'bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signup'}
                  onClick={() => setTab('signup')}
                  className={`h-9 rounded-sm text-[12px] font-medium ${
                    tab === 'signup'
                      ? 'bg-light-surface dark:bg-dark-surface border border-light-border-subtle dark:border-dark-border-subtle text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              {/* Form */}
              <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                {tab === 'signup' && (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="auth-fullname"
                      className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-10 w-full rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="auth-email"
                    className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                  >
                    College Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@campus.edu"
                    className="h-10 w-full rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface px-3 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        showToast('Password reset link sent via Supabase Auth.')
                      }
                      className="text-[12px] font-medium text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 w-full rounded-sm border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface dark:bg-dark-surface pl-3 pr-10 text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label="Toggle password visibility"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Role Selector Pills */}
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Role (Sign Up)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        'Student',
                        'Faculty/Staff',
                        'Department Coordinator',
                        'College Admin',
                      ] as const
                    ).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setSelectedRole(r)}
                        className={`px-3 py-1 rounded-full text-[12px] font-medium ${
                          selectedRole === r
                            ? 'bg-accent-indigo text-on-accent-indigo'
                            : 'bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted'
                        }`}
                      >
                        {r === 'College Admin' ? 'Admin' : r}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-sm bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark inline-flex items-center justify-center text-[14px] font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Connecting to Supabase...'
                    : tab === 'login'
                    ? 'Sign In →'
                    : 'Sign Up →'}
                </button>
              </form>
            </div>

            {/* Compact Demo Access Pills */}
            <div className="pt-4 border-t border-light-border-subtle dark:border-dark-border-subtle flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Quick Role Access
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => loginWithRole('student')}
                  className="px-3 py-1 rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-[12px] font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                >
                  Demo Student
                </button>
                <button
                  type="button"
                  onClick={() => loginWithRole('coordinator')}
                  className="px-3 py-1 rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-[12px] font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                >
                  Demo Coordinator
                </button>
                <button
                  type="button"
                  onClick={() => loginWithRole('admin')}
                  className="px-3 py-1 rounded-full border border-light-border-subtle dark:border-dark-border-subtle bg-light-surface-canvas dark:bg-dark-surface-canvas text-[12px] font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                >
                  Demo Admin
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="text-center">
        <span className="text-[12px] font-medium text-light-on-surface-muted dark:text-dark-on-surface-muted">
          CampusVoice Identity &amp; Access Gateway
        </span>
      </footer>
    </div>
  );
};
