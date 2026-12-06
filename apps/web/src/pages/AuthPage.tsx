import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { api } from '../api/client';
import { LuvioWordmark } from '../components/ShowCraftLogo';
import { useToast } from '../components/ToastProvider';
import type { AuthResponse } from '../types/showcraft';

export type AuthMode = 'login' | 'signup' | 'forgot-password' | 'reset-password';

interface AuthPageProps {
  mode: AuthMode;
  onNavigate: (path: string) => void;
  onAuthenticated: (auth: AuthResponse) => void;
}

const SAMPLE_CARDS = [
  {
    name: 'Elena Vance',
    role: 'VP Growth · Northstar Cloud',
    avatar: '/media/avatar-elena.webp',
    quote:
      'Collect customer video reviews in two minutes and sync every approved quote to your site automatically.',
  },
  {
    name: 'Daniel Kim',
    role: 'Product Lead · Brightpath',
    avatar: '/media/avatar-andrew.webp',
    quote:
      'Interactive walkthroughs and privacy blur regions let our team ship product guides right after every release.',
  },
  {
    name: 'Amara Okafor',
    role: 'Marketing · Fernwood Goods',
    avatar: '/media/avatar-clara.webp',
    quote:
      'Shoppers rotate 3D finishes and scan QR codes right on desktop to see products in their room.',
  },
  {
    name: 'Rohan Mehta',
    role: 'Founder · Kinetix Audio',
    avatar: '/media/avatar-rohan.webp',
    quote:
      'Batch CSV rendering generates an entire month of brand-safe campaign creatives from one Brand Kit.',
  },
];

export default function AuthPage({ mode, onNavigate, onAuthenticated }: AuthPageProps) {
  const { notify } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState('');
  const [resetToken, setResetToken] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('token') ?? ''
      : '',
  );
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'reset-password') {
      if (!resetToken.trim() || password.length < 6) {
        setError('Valid reset token and password (minimum 6 characters) are required.');
        return;
      }
    } else {
      if (!email.trim() || !email.includes('@')) {
        setError('Please enter a valid work email address.');
        return;
      }
      if (mode !== 'forgot-password' && password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (mode === 'signup' && (!fullName.trim() || !workspaceName.trim())) {
        setError('Please enter your full name and workspace name.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'forgot-password') {
        const res = await api.forgotPassword(email.trim());
        setResetSent(true);
        if (res.devResetToken) setDevResetToken(res.devResetToken);
        notify('Password reset instructions sent if the account exists.');
      } else if (mode === 'reset-password') {
        await api.resetPassword(resetToken.trim(), password);
        setResetSuccess(true);
        notify('Password updated — please sign in');
      } else if (mode === 'login') {
        const auth = await api.login(email.trim(), password);
        onAuthenticated(auth);
        notify(`Welcome back, ${auth.user.fullName}`);
      } else {
        const auth = await api.register({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          workspaceName: workspaceName.trim(),
        });
        onAuthenticated(auth);
        notify(`Workspace ${auth.workspace.name} created`);
      }
    } catch (err) {
      let msg = 'Unable to complete request.';
      if (err instanceof Error && err.message) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          msg = parsed.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#FAF9F6] text-zinc-900 lg:grid-cols-12">
      {/* Left Auth Form Column */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-5 lg:py-10">
        <div className="flex items-center justify-between">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            aria-label="LuvioIQ"
            className="inline-flex items-center"
          >
            <LuvioWordmark isDark={false} className="h-7 w-auto" />
          </a>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </button>
        </div>

        <div className="mx-auto my-8 w-full max-w-md">
          {/* Editorial 3-Step Onboarding Strip */}
          {mode === 'signup' && (
            <div className="mb-6 flex items-center gap-3 text-[11px] font-medium text-zinc-500">
              <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-950">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950 text-[10px] text-white">
                  1
                </span>
                Register
              </span>
              <span className="h-px flex-1 bg-stone-300" />
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-stone-300 text-[10px]">
                  2
                </span>
                Brand Kit
              </span>
              <span className="h-px flex-1 bg-stone-300" />
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-stone-300 text-[10px]">
                  3
                </span>
                Publish
              </span>
            </div>
          )}

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-xl font-bold tracking-tight text-zinc-950">
              {mode === 'login'
                ? 'Sign in to LuvioIQ'
                : mode === 'signup'
                  ? 'Create your workspace'
                  : mode === 'reset-password'
                    ? 'Set a new password'
                    : 'Reset your password'}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              {mode === 'login'
                ? 'Enter your credentials to access your Brand Kit and studios.'
                : mode === 'signup'
                  ? 'Start collecting testimonials, tours & 3D showcases in minutes.'
                  : mode === 'reset-password'
                    ? 'Enter a strong new password for your LuvioIQ account.'
                    : 'Enter your account email and we will send reset instructions.'}
            </p>

            {resetSuccess ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Password updated
                </div>
                <p className="mt-1.5 text-emerald-800">
                  Your password has been updated. Sign in with your new credentials.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="mt-4 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                >
                  Sign In Now
                </button>
              </div>
            ) : resetSent ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Check your inbox
                </div>
                <p className="mt-1.5 text-emerald-800">
                  If an account exists for {email}, password reset instructions have been sent.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {devResetToken && (
                    <button
                      type="button"
                      onClick={() => {
                        setResetToken(devResetToken);
                        setResetSent(false);
                        onNavigate(`/reset-password?token=${encodeURIComponent(devResetToken)}`);
                      }}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      Continue to Reset Form
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                  >
                    Return to Sign In
                  </button>
                </div>
              </div>
            ) : (
              <>
                {mode !== 'forgot-password' && mode !== 'reset-password' && (
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() =>
                        notify(
                          'Single Sign-On is disabled in this environment. Use your work email below.',
                          'info',
                        )
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-stone-300 bg-white py-2.5 text-xs font-semibold text-zinc-800 transition hover:border-zinc-950 hover:bg-stone-50"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                        />
                      </svg>
                      Continue with Google
                    </button>

                    <div className="my-5 flex items-center gap-3">
                      <div className="h-px flex-1 bg-stone-200" />
                      <span className="text-[11px] font-medium text-zinc-400">or</span>
                      <div className="h-px flex-1 bg-stone-200" />
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                  {mode === 'signup' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Jordan Lee"
                          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#5B5FEF] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700">
                          Workspace Name
                        </label>
                        <input
                          type="text"
                          required
                          value={workspaceName}
                          onChange={(e) => setWorkspaceName(e.target.value)}
                          placeholder="Acme Inc."
                          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#5B5FEF] focus:outline-none"
                        />
                      </div>
                    </>
                  )}

                  {mode === 'reset-password' ? (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700">
                        Reset Token
                      </label>
                      <input
                        type="text"
                        required
                        value={resetToken}
                        onChange={(e) => setResetToken(e.target.value)}
                        placeholder="Paste reset token from email"
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-[#5B5FEF] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700">Work Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#5B5FEF] focus:outline-none"
                      />
                    </div>
                  )}

                  {mode !== 'forgot-password' && (
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-zinc-700">
                          Password
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => onNavigate('/forgot-password')}
                            className="text-[11px] font-medium text-zinc-500 hover:text-zinc-950"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#5B5FEF] focus:outline-none"
                      />
                    </div>
                  )}

                  {error && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {mode === 'login'
                      ? 'Continue'
                      : mode === 'signup'
                        ? 'Create Workspace'
                        : mode === 'reset-password'
                          ? 'Update Password'
                          : 'Send Reset Link'}
                  </button>
                </form>

                <div className="mt-5 border-t border-stone-200 pt-4 text-center text-xs text-zinc-500">
                  {mode === 'login' ? (
                    <>
                      Don&apos;t have an account?{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('/signup')}
                        className="font-semibold text-zinc-950 hover:underline"
                      >
                        Start free
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('/login')}
                        className="font-semibold text-zinc-950 hover:underline"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-zinc-400">
          LuvioIQ Visual Conversion Suite · Workspace onboarding
        </p>
      </div>

      {/* Right Column: Editorial Sample Proof Wall */}
      <div className="hidden flex-col justify-center border-l border-stone-200 bg-[#F3EFE6] p-10 lg:col-span-7 lg:flex">
        <div className="mx-auto w-full max-w-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950">
              Built for teams shipping{' '}
              <span className="font-editorial font-normal italic text-[#5B5FEF]">
                visual proof
              </span>
            </h2>
            <span className="rounded-full border border-stone-300 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-zinc-600">
              Sample Showcase
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            {SAMPLE_CARDS.map((card, idx) => (
              <div
                key={card.name}
                className={`hover-lift-card rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm ${
                  idx % 2 === 1 ? 'translate-y-4' : ''
                }`}
              >
                <div className="text-xs tracking-wider text-amber-400">★★★★★</div>
                <p className="mt-2.5 text-xs leading-relaxed text-zinc-700">“{card.quote}”</p>
                <div className="mt-4 flex items-center gap-2.5 border-t border-stone-100 pt-3">
                  <img
                    src={card.avatar}
                    alt={card.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                  <div>
                    <div className="text-xs font-bold text-zinc-950">{card.name}</div>
                    <div className="text-[10px] text-zinc-500">{card.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
