import React, { useState } from 'react';
import { Sun, Moon, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCampusVoice } from '../context/CampusVoiceContext';
import { CampusVoiceLogo } from '../components/CampusVoiceLogo';

export const AuthPage: React.FC = () => {
  const { theme, toggleTheme, navigate, signIn, signUp, resetPassword, showToast } =
    useCampusVoice();

  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<'student' | 'faculty_staff'>(
    'student'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    setIsSubmitting(true);

    try {
      if (tab === 'signup') {
        const res = await signUp({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          role: selectedRole,
        });
        if (res.error) {
          setAuthError(res.error);
        } else if (res.needsConfirmation) {
          setAuthInfo(
            'Account created. Please check your email to confirm your address before signing in.'
          );
        }
      } else {
        const res = await signIn(email.trim(), password);
        if (res.error) {
          setAuthError(res.error);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setAuthInfo(null);
    if (!email.trim()) {
      setAuthError('Enter your campus email address first to reset your password.');
      return;
    }
    setIsSubmitting(true);
    const res = await resetPassword(email.trim());
    setIsSubmitting(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      setAuthInfo('Password reset link sent to your email.');
      showToast('Password reset email sent.');
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-light-on-surface dark:text-dark-on-surface font-body antialiased transition-colors duration-200 flex flex-col justify-between px-4 md:px-12 py-6 gap-8">
      {/* Top-Center Floating Pill Navbar (Stitch Screen 2) */}
      <header className="flex justify-center">
        <nav
          aria-label="Authentication navigation"
          className="inline-flex items-center justify-between gap-4 md:gap-8 h-12 px-2.5 pl-4 rounded-full bg-[#09070F]/[0.05] dark:bg-white/[0.06] backdrop-blur-2xl backdrop-saturate-[190%] border border-[#09070F]/[0.08] dark:border-white/[0.12] shadow-[0_8px_28px_-6px_rgba(9,7,15,0.10),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_10px_32px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)]"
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
              CampusVoice // Institutional Access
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

                {authError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 font-sans text-sm text-rose-600 dark:text-rose-300 flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>{authError}</span>
                  </div>
                )}
                {authInfo && (
                  <div
                    role="status"
                    className="p-3 rounded-sm border border-[#7C3AED]/40 bg-[#7C3AED]/10 text-[12px] font-medium text-[#7C3AED]"
                  >
                    {authInfo}
                  </div>
                )}

                {tab === 'signup' && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      Role (Sign Up)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { value: 'student', label: 'Student' },
                          { value: 'faculty_staff', label: 'Faculty / Staff' },
                        ] as const
                      ).map((r) => (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => setSelectedRole(r.value)}
                          className={`px-3 py-1 rounded-full text-[12px] font-medium ${
                            selectedRole === r.value
                              ? 'bg-accent-indigo text-on-accent-indigo'
                              : 'bg-light-surface-canvas dark:bg-dark-surface-canvas border border-light-border-subtle dark:border-dark-border-subtle text-light-on-surface-muted dark:text-dark-on-surface-muted'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tab === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-[12px] font-medium text-[#7C3AED] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-lg bg-light-cta-dark dark:bg-dark-cta-dark text-light-on-cta-dark dark:text-dark-on-cta-dark inline-flex items-center justify-center text-[14px] font-medium hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Signing in...'
                    : tab === 'login'
                    ? 'Sign In →'
                    : 'Sign Up →'}
                </button>
              </form>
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
