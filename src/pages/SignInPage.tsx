import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { setPageMeta } from '../utils/seo';
import { cn } from '../utils/format';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

function safeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/dashboard';
  return raw;
}

function getPasswordStrength(value: string): { score: number; label: string; color: string } {
  if (!value) return { score: 0, label: '', color: 'bg-zinc-700' };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-lime-400' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-400' };
}

function DiscordLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.11 13.11 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-.9 2.4-2 3.1l3.2 2.5c1.9-1.7 3-4.3 3-7.3 0-.7-.1-1.5-.2-2.2H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2l-3.3 2.6C4.7 19.7 8.1 22 12 22z"
      />
      <path
        fill="#FBBC05"
        d="M6.3 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9L3 7.5C2.4 8.9 2 10.4 2 12s.4 3.1 1 4.5l3.3-2.6z"
      />
      <path
        fill="#4285F4"
        d="M12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8.1 2 4.7 4.3 3 7.5l3.3 2.6C7.1 7.7 9.4 5.9 12 5.9z"
      />
    </svg>
  );
}

export function SignInPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get('redirect'));
  const resetToken = searchParams.get('reset');
  const oauthError = searchParams.get('error');
  const referralCode = (searchParams.get('ref') || '').trim().toUpperCase().slice(0, 24);

  const { login, signup, isAuthenticated, appConfig } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>(resetToken ? 'reset' : referralCode ? 'signup' : 'signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  useEffect(() => {
    const titles: Record<AuthMode, string> = {
      signin: 'Sign In',
      signup: 'Create Account',
      forgot: 'Reset Password',
      reset: 'Set New Password',
    };
    setPageMeta(
      `${titles[mode]} — ${SITE_CONFIG.brandFull}`,
      'Sign in or create your ArjunXCorporation account to manage orders, license keys, and receive 10 free OSINT tokens.'
    );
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
        const user = await signup(name, email, password, remember, referralCode || undefined);
        const totalStart = (appConfig.freeSignupTokens ?? 10) + (referralCode ? appConfig.referralBonusTokens ?? 10 : 0);
        showToast({
          title: referralCode ? `Account created · +${totalStart} tokens` : 'Account created',
          description: `Signed in as ${user.email}. Checkout is now unlocked.`,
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
        title: `${provider === 'discord' ? 'Discord' : 'Google'} sign-in unavailable`,
        description: `Sign-in with ${provider === 'discord' ? 'Discord' : 'Google'} is temporarily unavailable. Please use email and password.`,
        variant: 'info',
      });
      return;
    }
    window.location.href = `/api/auth/${provider}`;
  };

  const perks = [
    {
      icon: KeyRound,
      title: `${appConfig.freeSignupTokens ?? 10} Free OSINT Tokens`,
      desc: `Every new account starts with ${appConfig.freeSignupTokens ?? 10} free tokens for Vehicle OSINT.`,
    },
    {
      icon: ShoppingBag,
      title: 'Synced Cart & Orders',
      desc: 'Pick up your bag and order history across every device.',
    },
    {
      icon: ShieldCheck,
      title: 'Protected Accounts',
      desc: 'Scrypt-hashed passwords and server-verified checkout totals.',
    },
  ];

  return (
    <section className="relative flex min-h-screen items-center justify-center px-4 pt-24 pb-24 sm:px-6">
      <div className="w-full max-w-5xl">
        {searchParams.get('redirect') && mode !== 'reset' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full border border-red-500/35 bg-red-500/10 px-4 py-1.5 text-xs font-medium text-red-200 shadow-[0_0_24px_-10px_rgba(239,68,68,0.6)] backdrop-blur-md"
          >
            <Lock className="h-3.5 w-3.5 text-red-400" />
            Sign in or create an account to continue
          </motion.div>
        )}

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* LEFT BRAND SHOWCASE PANEL */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative hidden flex-col justify-between overflow-hidden rounded-[2rem] border border-white/[0.09] bg-gradient-to-br from-[#190508]/85 via-[#0c0204]/90 to-[#060102]/95 p-8 backdrop-blur-2xl lg:col-span-5 lg:flex"
          >
            {/* Rotating precision orbital rings behind mascot */}
            <div
              className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full border border-dashed border-red-500/20 ax-orbit-ring"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full border border-white/[0.06] ax-orbit-ring-reverse"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute bottom-0 left-1/2 h-56 w-72 -translate-x-1/2 rounded-full bg-red-600/20 blur-3xl"
              aria-hidden="true"
            />

            {/* Top brand wordmark */}
            <div className="relative z-10">
              <p className="font-display text-3xl font-extrabold tracking-[0.14em] text-white">
                {SITE_CONFIG.heroWordmark}
              </p>
              <div className="mt-1 inline-flex flex-col gap-1">
                <span className="brand-wordmark-glow font-display text-[11px] font-bold tracking-[0.42em] uppercase">
                  CORPORATION
                </span>
                <span className="corp-laser-line h-[1.5px] w-full rounded-full" />
              </div>
              <p className="shiny-text mt-3 text-sm font-medium">{SITE_CONFIG.tagline}</p>
            </div>

            {/* Subtle floating mascot silhouette */}
            <div className="relative z-10 my-4 flex justify-center">
              <img
                src="/hero/blaze-character.jpg"
                alt="ArjunXCorporation cyber mascot"
                className="hero-character-float h-52 w-52 object-contain mix-blend-screen"
                style={{
                  maskImage:
                    'radial-gradient(ellipse 68% 72% at 50% 48%, #000 45%, rgba(0,0,0,0.4) 70%, transparent 94%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 68% 72% at 50% 48%, #000 45%, rgba(0,0,0,0.4) 70%, transparent 94%)',
                }}
              />
            </div>

            {/* Member benefits */}
            <div className="relative z-10 space-y-3.5 border-t border-white/[0.08] pt-5">
              {perks.map((perk) => {
                const Icon = perk.icon;
                return (
                  <div key={perk.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-400">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">{perk.title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-zinc-400">{perk.desc}</p>
                    </div>
                  </div>
                );
              })}

              <Link
                to="/products"
                className="mt-2 inline-flex items-center gap-1.5 pt-2 text-xs font-semibold text-zinc-400 transition hover:text-red-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Catalog
              </Link>
            </div>
          </motion.div>

          {/* RIGHT ORBITING-BEAM AUTH CONSOLE */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-center lg:col-span-7"
          >
            <div className="auth-beam-card">
              <div className="auth-beam-card-inner p-6 sm:p-9">
                {/* Sliding mode switcher for Sign In / Create Account */}
                {(mode === 'signin' || mode === 'signup') && (
                  <div className="relative mb-6 grid grid-cols-2 rounded-2xl border border-white/[0.08] bg-black/50 p-1">
                    {(
                      [
                        { key: 'signin', label: 'Sign In' },
                        { key: 'signup', label: 'Create Account' },
                      ] as const
                    ).map((tab) => {
                      const active = mode === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => {
                            setError(null);
                            setDevResetUrl(null);
                            setMode(tab.key);
                          }}
                          className={cn(
                            'relative z-10 rounded-xl py-2.5 text-xs font-bold tracking-wide transition-colors sm:text-sm',
                            active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="auth-mode-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-b from-red-500 to-red-600 shadow-[0_8px_22px_-8px_rgba(239,68,68,0.85)]"
                            />
                          )}
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <AnimatePresence mode="wait">
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                  >
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {mode === 'signin' ? (
                        <>
                          Welcome <span className="blaze-text-gradient">Back</span>
                        </>
                      ) : mode === 'signup' ? (
                        <>
                          Join <span className="blaze-text-gradient">ArjunX</span>
                        </>
                      ) : mode === 'forgot' ? (
                        <>
                          Reset <span className="blaze-text-gradient">Password</span>
                        </>
                      ) : (
                        <>
                          New <span className="blaze-text-gradient">Password</span>
                        </>
                      )}
                    </h1>
                    <p className="mt-1.5 text-sm text-zinc-400">
                      {mode === 'signin'
                        ? 'Access your orders, issued licenses, and synced cart.'
                        : mode === 'signup'
                          ? 'Create your account to unlock instant purchasing.'
                          : mode === 'forgot'
                            ? 'Enter your registered email to receive a reset link.'
                            : 'Choose a strong password with at least 8 characters.'}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {referralCode && mode === 'signup' && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    <KeyRound className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>
                      Invite code <strong className="font-mono text-white">{referralCode}</strong>{' '}
                      applied — you&apos;ll earn{' '}
                      <strong className="font-mono text-white">
                        +{(appConfig.freeSignupTokens ?? 10) + (appConfig.referralBonusTokens ?? 10)}
                      </strong>{' '}
                      total OSINT tokens on signup.
                    </span>
                  </div>
                )}

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5 rounded-xl border border-red-500/45 bg-red-500/12 px-3.5 py-2.5 text-xs font-medium text-red-200"
                  >
                    {error}
                  </motion.div>
                )}

                {devResetUrl && (
                  <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                    SMTP is not configured yet.{' '}
                    <Link to={devResetUrl} className="font-semibold text-white underline">
                      Open Reset Link
                    </Link>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                        Full Name
                      </label>
                      <div className="ax-auth-input flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 transition-all">
                        <User className="h-4 w-4 shrink-0 text-zinc-500" />
                        <input
                          id="auth-name"
                          type="text"
                          required
                          minLength={2}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your name"
                          className="w-full bg-transparent py-2.5 text-sm text-white placeholder-zinc-500 outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {mode !== 'reset' && (
                    <div>
                      <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                        Email
                      </label>
                      <div className="ax-auth-input flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 transition-all">
                        <Mail className="h-4 w-4 shrink-0 text-zinc-500" />
                        <input
                          id="auth-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full bg-transparent py-2.5 text-sm text-white placeholder-zinc-500 outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {mode !== 'forgot' && (
                    <div>
                      <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                        {mode === 'reset' ? 'New Password' : 'Password'}
                      </label>
                      <div className="ax-auth-input flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 transition-all">
                        <Lock className="h-4 w-4 shrink-0 text-zinc-500" />
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={mode === 'signin' ? 1 : 8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={mode === 'signin' ? '••••••••' : 'Minimum 8 characters'}
                          className="w-full bg-transparent py-2.5 text-sm text-white placeholder-zinc-500 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="text-zinc-400 transition hover:text-white"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      {/* Password strength meter on Sign Up / Reset */}
                      {(mode === 'signup' || mode === 'reset') && password.length > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="grid flex-1 grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((level) => (
                              <span
                                key={level}
                                className={cn(
                                  'h-1 rounded-full transition-colors duration-200',
                                  level <= strength.score ? strength.color : 'bg-white/10'
                                )}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                            {strength.label}
                          </span>
                        </div>
                      )}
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
                        Keep me signed in
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setMode('forgot');
                        }}
                        className="font-semibold text-red-400 transition hover:text-red-300 hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-crimson btn-shimmer group flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white disabled:opacity-65"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Authenticating...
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
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </form>

                {(mode === 'signin' || mode === 'signup') && (
                  <>
                    <div className="my-5 flex items-center gap-3 text-[10.5px] font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                      <span className="h-px flex-1 bg-white/[0.08]" />
                      or continue with
                      <span className="h-px flex-1 bg-white/[0.08]" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleOAuth('discord')}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#5865F2] py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_-10px_rgba(88,101,242,0.85)] transition hover:-translate-y-0.5 hover:brightness-110"
                      >
                        <DiscordLogo />
                        Discord
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOAuth('google')}
                        className="flex items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/[0.06] py-2.5 text-xs font-bold text-white transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.11]"
                      >
                        <GoogleLogo />
                        Google
                      </button>
                    </div>
                  </>
                )}

                {(mode === 'forgot' || mode === 'reset') && (
                  <p className="mt-6 text-center text-xs text-zinc-400">
                    Remembered it?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setMode('signin');
                      }}
                      className="font-semibold text-red-400 hover:underline"
                    >
                      Back to Sign In
                    </button>
                  </p>
                )}
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-zinc-500">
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
          </motion.div>
        </div>
      </div>
    </section>
  );
}
