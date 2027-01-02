import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { GoogleAuthModal, GoogleMark } from './GoogleAuthModal';
import { useKoma } from '../../context/KomaContext';
import {
  generateUsername,
  getFirstName,
  getPasswordStrength,
  validateEmail,
} from '../../data/auth';
import type { AuthMode, CatalogSeries } from '../../types/manga';

interface AuthPageProps {
  initialMode: AuthMode;
}

type AuthView = AuthMode | 'reset';

interface CoverColumnProps {
  covers: string[];
  direction: 'up' | 'down';
  durationSec: number;
  offsetClass?: string;
  hideOnMobile?: boolean;
}

function CoverColumn({
  covers,
  direction,
  durationSec,
  offsetClass = '',
  hideOnMobile = false,
}: CoverColumnProps) {
  const doubled = [...covers, ...covers];
  return (
    <div
      className={`overflow-hidden ${hideOnMobile ? 'hidden lg:block' : 'block'} ${offsetClass}`}
      aria-hidden="true"
    >
      <div
        className={`flex flex-col gap-3 ${
          direction === 'up' ? 'koma-cover-wall-track-up' : 'koma-cover-wall-track-down'
        }`}
        style={{
          ['--drift-duration' as string]: `${durationSec}s`,
        }}
      >
        {doubled.map((src, idx) => (
          <div
            key={`${src}-${idx}`}
            className="aspect-[3/4] w-full overflow-hidden rounded-[14px]"
            style={{ backgroundColor: '#191918' }}
          >
            <img
              src={src}
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover select-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function LivingCoverWall({
  variant,
  catalog,
}: {
  variant: 'mobile' | 'desktop';
  catalog: CatalogSeries[];
}) {
  const columns = useMemo(() => {
    const pool = Array.from(
      new Set(
        catalog
          .map((series) => series.cover)
          .filter((src): src is string => Boolean(src))
      )
    );
    if (pool.length === 0) {
      return [];
    }
    const colCount = variant === 'desktop' ? 4 : 3;
    const perCol = 5;
    return Array.from({ length: colCount }, (_, colIdx) => {
      const items: string[] = [];
      for (let i = 0; i < perCol; i += 1) {
        items.push(pool[(colIdx * 4 + i) % pool.length]);
      }
      return items;
    });
  }, [variant, catalog]);

  const durations = variant === 'desktop' ? [34, 29, 36, 31] : [30, 35, 28];

  if (columns.length === 0) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 28% 24%, rgba(200, 138, 85, 0.22), transparent 58%)',
          }}
        />
        <div className="koma-auth-veil absolute inset-0" />
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div
        className={`absolute inset-[-18%] grid ${
          variant === 'desktop' ? 'grid-cols-4 gap-3.5' : 'grid-cols-3 gap-2.5'
        }`}
        style={{
          transform: 'rotate(-10deg) scale(1.18)',
          transformOrigin: 'center center',
        }}
      >
        {columns.map((covers, idx) => (
          <CoverColumn
            key={`${variant}-col-${idx}`}
            covers={covers}
            direction={idx % 2 === 0 ? 'up' : 'down'}
            durationSec={durations[idx] ?? 32}
            offsetClass={idx % 2 === 1 ? 'mt-8' : ''}
          />
        ))}
      </div>
      <div className="koma-auth-veil absolute inset-0" />
    </div>
  );
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const {
    catalog,
    siteControls,
    signIn,
    signUp,
    signInWithGoogle,
    exitAuth,
    showToast,
    acquireOverlayLock,
  } = useKoma();

  const [view, setView] = useState<AuthView>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);
  const [isGoogleOpen, setIsGoogleOpen] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    general?: string;
    duplicateEmail?: boolean;
  }>({});

  useEffect(() => {
    setView(initialMode);
    setErrors({});
    setResetSentEmail(null);
  }, [initialMode]);

  const isSignUp = view === 'signup';
  const isReset = view === 'reset';

  const previewUsername = useMemo(() => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    return generateUsername(trimmed);
  }, [name]);

  const passwordStrength = useMemo(
    () => (password.length > 0 ? getPasswordStrength(password) : null),
    [password]
  );

  const switchMode = (nextMode: AuthMode) => {
    if (isSubmitting) return;
    setView(nextMode);
    setErrors({});
    setResetSentEmail(null);
  };

  const openReset = () => {
    if (isSubmitting) return;
    setView('reset');
    setErrors({});
    setResetSentEmail(null);
  };

  const headline = isReset
    ? 'Reset password.'
    : isSignUp
      ? 'Start your archive.'
      : 'Welcome back.';

  const subtitle = isReset
    ? 'Enter your email and we will send a quiet recovery link.'
    : isSignUp
      ? 'Create a Koma account to keep every shelf and chapter close.'
      : 'Sign in to continue right where you left off.';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrors({});

    if (isReset) {
      const trimmedEmail = email.trim().toLowerCase();
      if (!validateEmail(trimmedEmail)) {
        setErrors({ email: 'Please enter a valid email address.' });
        return;
      }
      setResetSentEmail(trimmedEmail);
      showToast(`Reset link sent to ${trimmedEmail}`, { variant: 'success' });
      return;
    }

    if (isSignUp) {
      if (!siteControls.allowSignUps) {
        setErrors({ general: 'New sign ups are temporarily paused.' });
        return;
      }
      setIsSubmitting(true);
      try {
        const res = await signUp({ name, email, password });
        if (!res.ok) {
          setErrors({
            [res.field]: res.error,
            duplicateEmail: res.duplicateEmail,
          });
          return;
        }
        showToast(`Welcome to Koma, ${getFirstName(res.user.name)}`, {
          variant: 'success',
        });
        exitAuth();
      } catch {
        setErrors({ general: 'Unable to create account right now.' });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await signIn({ email, password });
      if (!res.ok) {
        setErrors({ [res.field]: res.error });
        return;
      }
      showToast(`Welcome back, ${getFirstName(res.user.name)}`, {
        variant: 'success',
      });
      exitAuth();
    } catch {
      setErrors({ general: 'Unable to sign in right now.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSelect = async (account: { name?: string; email: string }) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await signInWithGoogle(account);
      setIsGoogleOpen(false);
      if (!res.ok) {
        setErrors({ general: res.error });
        return;
      }
      showToast('Signed in with Google', { variant: 'success' });
      exitAuth();
    } catch {
      setIsGoogleOpen(false);
      setErrors({ general: 'Unable to sign in with Google right now.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeSegmentIndex = isSignUp ? 1 : 0;

  return (
    <div
      className="koma-page-enter relative min-h-dvh w-full overflow-x-clip lg:grid lg:grid-cols-[55%_45%]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* DESKTOP LEFT — 55% Living Cover Wall + Signature Lockup */}
      <aside className="relative hidden min-h-dvh overflow-hidden lg:block">
        <LivingCoverWall variant="desktop" catalog={catalog} />
        <div className="koma-auth-vignette-desktop pointer-events-none absolute inset-0" />

        {/* Floating top-left frosted Back pill */}
        <button
          type="button"
          onClick={exitAuth}
          className="koma-auth-back-pill absolute left-7 top-7 z-20 inline-flex h-[40px] items-center gap-2 rounded-full px-4 text-[13px] font-semibold active:scale-[0.97]"
        >
          <ArrowLeft size={16} strokeWidth={1.9} aria-hidden="true" />
          <span>Back to Koma</span>
        </button>

        {/* Bottom-left brand lockup */}
        <div className="relative z-10 flex h-full flex-col justify-end p-12 xl:p-14">
          <div className="max-w-[440px]">
            <div className="inline-flex">
              <BrandLogo tone="light-on-dark" size="footer" />
            </div>
            <p
              className="mt-4 text-[26px] font-extrabold leading-[1.2] tracking-[-0.03em] text-balance xl:text-[30px]"
              style={{ color: '#F7F6F3' }}
            >
              Every chapter, shelf, and story — in one quiet place.
            </p>
            <p
              className="mt-2.5 text-[14px] leading-[1.55]"
              style={{ color: 'rgba(247, 246, 243, 0.72)' }}
            >
              Read distraction-free, curate personal shelves, and return right to
              your last panel across sessions.
            </p>
          </div>
        </div>
      </aside>

      {/* MOBILE TOP — Full-Bleed Living Cover Wall fading seamlessly into --bg-canvas */}
      <div className="relative h-[232px] w-full overflow-hidden sm:h-[245px] lg:hidden">
        <LivingCoverWall variant="mobile" catalog={catalog} />
        <div
          className="koma-auth-fade-mobile pointer-events-none absolute inset-x-0 top-0"
          style={{ bottom: '-2px' }}
        />
        <button
          type="button"
          onClick={exitAuth}
          aria-label="Go back"
          className="koma-auth-back-pill absolute left-4 top-[14px] z-20 inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:scale-[0.94]"
          style={{ top: 'calc(14px + env(safe-area-inset-top))' }}
        >
          <ArrowLeft size={18} strokeWidth={1.9} aria-hidden="true" />
        </button>
      </div>

      {/* FORM COLUMN — Pure open-canvas auth flow (zero outer card box, zero hairlines) */}
      <section className="relative flex w-full flex-col justify-start px-[22px] pb-9 pt-1 lg:min-h-dvh lg:justify-center lg:px-12 lg:py-12">
        <div className="relative mx-auto w-full max-w-[400px]">
          {/* Faint Japanese watermark whisper behind mobile title */}
          <span
            aria-hidden="true"
            className="koma-watermark pointer-events-none absolute -top-6 right-0 text-[84px] leading-none lg:hidden"
            style={{ opacity: 0.55 }}
          >
            コマ
          </span>

          {/* Mobile compact brand mark where fade finishes */}
          <div className="relative z-[1] mb-3.5 lg:hidden">
            <BrandLogo tone="adaptive" size="header" />
          </div>

          {/* Morphing Headline & 1-line Subtitle */}
          <div className="relative z-[1]">
            <h1
              className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.03em] lg:text-[32px]"
              style={{ color: 'var(--text-primary)' }}
            >
              {headline}
            </h1>
            <p
              className="mt-1.5 text-[14px] leading-[1.5]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {subtitle}
            </p>
          </div>

          {/* Sliding 2-tab Segmented Pill (hidden during inline Reset Password) */}
          {!isReset && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="koma-auth-segment-track relative mt-6 grid h-[44px] w-full grid-cols-2 items-center rounded-full p-1"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full"
                style={{
                  backgroundColor: '#C88A55',
                  transform: `translateX(${activeSegmentIndex * 100}%)`,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={!isSignUp}
                onClick={() => switchMode('signin')}
                className="relative z-[1] h-full rounded-full border-none bg-transparent text-[13.5px] transition-colors"
                style={{
                  color: !isSignUp ? '#141413' : 'var(--text-secondary)',
                  fontWeight: !isSignUp ? 700 : 600,
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignUp}
                onClick={() => switchMode('signup')}
                className="relative z-[1] h-full rounded-full border-none bg-transparent text-[13.5px] transition-colors"
                style={{
                  color: isSignUp ? '#141413' : 'var(--text-secondary)',
                  fontWeight: isSignUp ? 700 : 600,
                }}
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Reset Password Confirmation State */}
          {isReset && resetSentEmail ? (
            <div className="koma-tab-settle mt-7 space-y-5">
              <div
                className="rounded-[20px] p-5"
                style={{
                  backgroundColor: 'rgba(200, 138, 85, 0.1)',
                  border: '1px solid rgba(200, 138, 85, 0.28)',
                }}
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    strokeWidth={2}
                    className="mt-0.5 shrink-0"
                    style={{ color: '#C88A55' }}
                    aria-hidden="true"
                  />
                  <div>
                    <p
                      className="text-[14px] font-bold leading-[1.35]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Check your inbox
                    </p>
                    <p
                      className="mt-1 text-[13px] leading-[1.5]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      We sent a password recovery link to{' '}
                      <strong
                        className="font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {resetSentEmail}
                      </strong>
                      .
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="koma-auth-primary-btn h-[50px] w-full rounded-full border-none text-[14.5px] font-bold"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-6 space-y-3.5"
            >
              {/* Full Name (Sign Up only) */}
              {isSignUp && (
                <div>
                  <label htmlFor="auth-full-name" className="sr-only">
                    Full name
                  </label>
                  <div className="relative">
                    <User
                      size={17}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                    <input
                      id="auth-full-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name || errors.general) {
                          setErrors((prev) => ({
                            ...prev,
                            name: undefined,
                            general: undefined,
                          }));
                        }
                      }}
                      placeholder="Full name"
                      data-invalid={errors.name ? 'true' : 'false'}
                      className="koma-auth-input h-[50px] w-full rounded-full pl-[46px] pr-[18px] text-[14.5px]"
                    />
                  </div>
                  {errors.name ? (
                    <p
                      role="alert"
                      className="mt-1.5 px-4 text-[12px] font-medium"
                      style={{ color: '#D96B5E' }}
                    >
                      {errors.name}
                    </p>
                  ) : previewUsername ? (
                    <p
                      className="mt-1.5 px-4 text-[11.5px] font-medium"
                      style={{ color: '#C88A55' }}
                    >
                      Your Koma handle: @{previewUsername}
                    </p>
                  ) : null}
                </div>
              )}

              {/* Email */}
              <div>
                <label htmlFor="auth-email" className="sr-only">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    strokeWidth={1.8}
                    className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email || errors.general || errors.duplicateEmail) {
                        setErrors((prev) => ({
                          ...prev,
                          email: undefined,
                          general: undefined,
                          duplicateEmail: undefined,
                        }));
                      }
                    }}
                    placeholder="Email address"
                    data-invalid={errors.email ? 'true' : 'false'}
                    className="koma-auth-input h-[50px] w-full rounded-full pl-[46px] pr-[18px] text-[14.5px]"
                  />
                </div>
                {errors.email && (
                  <p
                    role="alert"
                    className="mt-1.5 px-4 text-[12px] font-medium"
                    style={{ color: '#D96B5E' }}
                  >
                    {errors.email}{' '}
                    {errors.duplicateEmail && (
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="ml-0.5 inline border-none bg-transparent p-0 font-bold underline underline-offset-2"
                        style={{ color: '#C88A55' }}
                      >
                        Sign In instead
                      </button>
                    )}
                  </p>
                )}
              </div>

              {/* Password (hidden during Reset Password) */}
              {!isReset && (
                <div>
                  <label htmlFor="auth-password" className="sr-only">
                    {isSignUp ? 'Create password' : 'Password'}
                  </label>
                  <div className="relative">
                    <Lock
                      size={17}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        isSignUp ? 'new-password' : 'current-password'
                      }
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password || errors.general) {
                          setErrors((prev) => ({
                            ...prev,
                            password: undefined,
                            general: undefined,
                          }));
                        }
                      }}
                      placeholder={isSignUp ? 'Create password' : 'Password'}
                      data-invalid={errors.password ? 'true' : 'false'}
                      className="koma-auth-input h-[50px] w-full rounded-full pl-[46px] pr-[48px] text-[14.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-2.5 top-1/2 inline-flex h-[34px] w-[34px] -translate-y-1/2 items-center justify-center rounded-full border-none bg-transparent transition-colors hover:bg-[var(--bg-subtle)]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {showPassword ? (
                        <EyeOff size={17} strokeWidth={1.8} />
                      ) : (
                        <Eye size={17} strokeWidth={1.8} />
                      )}
                    </button>
                  </div>

                  {/* Sign Up slim 3-segment strength meter */}
                  {isSignUp && passwordStrength && (
                    <div className="mt-2 flex items-center gap-2 px-4">
                      <div
                        className="flex flex-1 gap-1.5"
                        aria-hidden="true"
                      >
                        {[1, 2, 3].map((segment) => (
                          <span
                            key={segment}
                            className="h-[3px] flex-1 rounded-full transition-colors duration-200"
                            style={{
                              backgroundColor:
                                segment <= passwordStrength.score
                                  ? '#C88A55'
                                  : 'var(--border-strong)',
                            }}
                          />
                        ))}
                      </div>
                      <span
                        className="text-[11px] font-semibold"
                        style={{
                          color:
                            passwordStrength.score === 1
                              ? 'var(--text-muted)'
                              : '#C88A55',
                        }}
                      >
                        {passwordStrength.label}
                      </span>
                    </div>
                  )}

                  {errors.password && (
                    <p
                      role="alert"
                      className="mt-1.5 px-4 text-[12px] font-medium"
                      style={{ color: '#D96B5E' }}
                    >
                      {errors.password}
                    </p>
                  )}
                </div>
              )}

              {/* Sign In inline Forgot Password */}
              {!isSignUp && !isReset && (
                <div className="flex justify-end px-1 pt-0.5">
                  <button
                    type="button"
                    onClick={openReset}
                    className="border-none bg-transparent p-0 text-[12.5px] font-semibold transition-opacity hover:opacity-80"
                    style={{ color: '#C88A55' }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {errors.general && (
                <p
                  role="alert"
                  className="px-4 text-[12.5px] font-medium leading-[1.45]"
                  style={{ color: '#D96B5E' }}
                >
                  {errors.general}
                </p>
              )}

              {isSignUp && !siteControls.allowSignUps && (
                <p
                  className="px-4 text-[12.5px] font-medium leading-[1.45]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  New sign ups are temporarily paused by Koma Studio.
                </p>
              )}

              {/* Primary Warm Caramel CTA */}
              <button
                type="submit"
                disabled={isSubmitting || (isSignUp && !siteControls.allowSignUps)}
                className="koma-auth-primary-btn mt-2 inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-full border-none text-[14.5px] font-bold disabled:opacity-60"
              >
                {isSubmitting && (
                  <Loader2
                    size={16}
                    strokeWidth={2.2}
                    className="koma-spinner"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isReset
                    ? 'Send Reset Link'
                    : isSignUp
                      ? 'Create Account'
                      : 'Sign In'}
                </span>
              </button>

              {isReset && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="inline-flex items-center gap-1.5 border-none bg-transparent p-1 text-[13px] font-semibold transition-opacity hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* Hairline-free "or" + Continue with Google */}
          {!isReset && (
            <>
              <div
                className="my-[14px] text-center text-[12px] font-medium lowercase"
                style={{ color: 'var(--text-muted)' }}
              >
                or
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsGoogleOpen(true)}
                className="inline-flex h-[48px] w-full items-center justify-center gap-2.5 rounded-full text-[14px] font-semibold transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.985] disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <GoogleMark size={18} />
                <span>Continue with Google</span>
              </button>
            </>
          )}
        </div>
      </section>

      <GoogleAuthModal
        open={isGoogleOpen}
        onClose={() => setIsGoogleOpen(false)}
        onSelectAccount={handleGoogleSelect}
        acquireOverlayLock={acquireOverlayLock}
      />
    </div>
  );
}
