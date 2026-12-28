import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

function safeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/dashboard';
  return raw;
}

export function SignInPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get('redirect'));
  const resetToken = searchParams.get('reset');
  const oauthError = searchParams.get('error');

  const { login, signup, isAuthenticated, appConfig } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>(resetToken ? 'reset' : 'signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  useEffect(() => {
    const titles: Record<AuthMode, string> = {
      signin: 'Sign In',
      signup: 'Create Account',
      forgot: 'Reset Password',
      reset: 'Set New Password',
    };
    document.title = `${titles[mode]} — ${SITE_CONFIG.brandFull}`;
  }, [mode]);

  useEffect(() => {
    if (resetToken) setMode('reset');
  }, [resetToken]);

  useEffect(() => {
    if (isAuthenticated && mode !== 'reset') {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, mode, navigate, redirectTo]);

  useEffect(() => {
    if (oauthError) {
      setError(`OAuth sign-in could not complete (${oauthError.replace(/_/g, ' ')}).`);
    }
  }, [oauthError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setDevResetUrl(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const user = await login(email, password, remember);
        showToast({
          title: `Welcome back, ${user.name}`,
          description: 'Your account and cart are synced.',
          variant: 'success',
        });
        navigate(redirectTo, { replace: true });
      } else if (mode === 'signup') {
        const user = await signup(name, email, password, remember);
        showToast({
          title: `Account created`,
          description: `Signed in as ${user.email}. You can now place orders.`,
          variant: 'success',
        });
        navigate(redirectTo, { replace: true });
      } else if (mode === 'forgot') {
        const res = await api.auth.forgotPassword(email);
        showToast({ title: 'Reset request sent', description: res.message, variant: 'info' });
        if (res.devResetUrl) {
          setDevResetUrl(res.devResetUrl);
        }
      } else if (mode === 'reset' && resetToken) {
        const res = await api.auth.resetPassword({ token: resetToken, newPassword: password });
        showToast({ title: 'Password updated', description: res.message, variant: 'success' });
        setPassword('');
        setMode('signin');
        navigate('/signin', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = (provider: 'discord' | 'google') => {
    const enabled =
      provider === 'discord' ? appConfig.discordOAuthEnabled : appConfig.googleOAuthEnabled;
    if (!enabled) {
      showToast({
        title: `${provider === 'discord' ? 'Discord' : 'Google'} OAuth not configured`,
        description: `Add ${provider.toUpperCase()}_CLIENT_ID and SECRET to .env to enable it.`,
        variant: 'info',
      });
      return;
    }
    window.location.href = `/api/auth/${provider}`;
  };

  return (
    <section className="flex min-h-screen items-center justify-center px-5 pt-24 pb-24">
      <div className="w-full max-w-md">
        {searchParams.get('redirect') && mode !== 'reset' && (
          <div className="mb-4 flex items-center justify-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-1.5 text-xs font-medium text-red-200 backdrop-blur-md">
            <Lock className="h-3.5 w-3.5 text-red-400" />
            Sign in or create an account to continue
          </div>
        )}

        <div className="auth-beam-card">
          <div className="auth-beam-card-inner p-7 sm:p-8">
            <div className="text-center">
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {mode === 'signin'
                  ? 'Welcome Back'
                  : mode === 'signup'
                    ? 'Create Account'
                    : mode === 'forgot'
                      ? 'Reset Password'
                      : 'New Password'}
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                {mode === 'signin'
                  ? 'Sign in to purchase, manage orders, and view your licenses.'
                  : mode === 'signup'
                    ? 'Create your ArjunXCorporation account to unlock checkout.'
                    : mode === 'forgot'
                      ? 'Enter your email to generate a secure password reset link.'
                      : 'Choose a new password with at least 8 characters.'}
              </p>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            {devResetUrl && (
              <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                SMTP is not configured locally. Dev reset link:{' '}
                <Link to={devResetUrl} className="font-semibold text-white underline">
                  Reset Password Now
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Arjun Kahar"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition outline-none focus:border-red-500/60 focus:bg-white/[0.07]"
                  />
                </div>
              )}

              {mode !== 'reset' && (
                <div>
                  <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition outline-none focus:border-red-500/60 focus:bg-white/[0.07]"
                  />
                </div>
              )}

              {mode !== 'forgot' && (
                <div>
                  <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    {mode === 'reset' ? 'New Password' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'signin' ? 1 : 8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signin' ? '••••••••' : 'Minimum 8 characters'}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pr-10 pl-3.5 text-sm text-white placeholder-zinc-500 transition outline-none focus:border-red-500/60 focus:bg-white/[0.07]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signin' && (
                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-zinc-400">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-white/20 bg-black/50 accent-red-500"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('forgot');
                    }}
                    className="font-medium text-red-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-crimson btn-shimmer flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold text-white disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Please wait...
                  </>
                ) : (
                  <>
                    {mode === 'signin'
                      ? 'Sign In'
                      : mode === 'signup'
                        ? 'Create Account'
                        : mode === 'forgot'
                          ? 'Send Reset Link'
                          : 'Update Password'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {(mode === 'signin' || mode === 'signup') && (
              <>
                <div className="my-5 flex items-center gap-3 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
                  <span className="h-px flex-1 bg-white/[0.08]" />
                  or continue with
                  <span className="h-px flex-1 bg-white/[0.08]" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleOAuth('discord')}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#5865F2] py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                  >
                    Discord
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOAuth('google')}
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] py-2.5 text-xs font-bold text-white transition hover:bg-white/[0.1]"
                  >
                    Google
                  </button>
                </div>
              </>
            )}

            <p className="mt-6 text-center text-xs text-zinc-400">
              {mode === 'signin' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('signup');
                    }}
                    className="font-semibold text-red-400 hover:underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('signin');
                    }}
                    className="font-semibold text-red-400 hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-zinc-500">
          By continuing you agree to our{' '}
          <Link to="/terms" className="text-zinc-300 underline decoration-white/20 hover:text-red-400">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="text-zinc-300 underline decoration-white/20 hover:text-red-400">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
