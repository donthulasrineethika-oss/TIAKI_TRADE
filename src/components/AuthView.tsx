import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigError,
} from '../lib/supabase';

export type AuthMode =
  | 'login'
  | 'signup'
  | 'forgot'
  | 'verify_pending'
  | 'update_password';

interface AuthViewProps {
  initialMode?: AuthMode;
  initialNotice?: string | null;
  initialError?: string | null;
  onContinueAsGuest?: () => void;
  onPasswordUpdated?: () => void;
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your email address is not verified yet. Check your inbox or resend the verification email below.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  return message;
}

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  initialNotice = null,
  initialError = null,
  onContinueAsGuest,
  onPasswordUpdated,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [needsVerificationHelp, setNeedsVerificationHelp] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialNotice) setNotice(initialNotice);
  }, [initialNotice]);

  useEffect(() => {
    if (initialError) setError(initialError);
  }, [initialError]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setError(null);
    setNotice(null);
    setNeedsVerificationHelp(false);
  };

  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="max-w-md mx-auto my-6 bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#C89F5D]">
            Authentication Setup Required
          </div>
          <h1 className="text-xl font-semibold text-slate-100">
            {supabaseConfigError?.includes('secret')
              ? 'Invalid Browser API Key Configured'
              : 'Supabase is not configured'}
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            {supabaseConfigError?.includes('secret')
              ? supabaseConfigError
              : 'To enable email sign-up, login, and password recovery, configure both public environment variables in your AI Studio Secrets and restart the server:'}
          </p>
        </div>

        <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 text-xs font-mono text-slate-300 space-y-1.5">
          <div>VITE_SUPABASE_URL</div>
          <div>VITE_SUPABASE_PUBLISHABLE_KEY</div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          Use your Supabase Project URL and Publishable key only. Never place
          secret or service_role keys in frontend code.
        </p>

        {onContinueAsGuest && (
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="w-full flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>Continue in Local Simulation Mode</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>
    );
  }

  const client = supabase;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsVerificationHelp(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const { error: signInError } = await client.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (signInError) {
        if (signInError.message.toLowerCase().includes('email not confirmed')) {
          setNeedsVerificationHelp(true);
        }
        setError(mapAuthError(signInError.message));
      } else {
        setPassword('');
      }
    } catch {
      setError('Unable to reach authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsVerificationHelp(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter an email address and password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpError } = await client.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (signUpError) {
        setError(mapAuthError(signUpError.message));
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setError(
          'An account with this email already exists. Try signing in instead.'
        );
        return;
      }

      setPassword('');
      setConfirmPassword('');

      if (!data.session) {
        setMode('verify_pending');
        setNotice(
          `Verification link sent to ${trimmedEmail}. Confirm your email to activate your account.`
        );
      }
    } catch {
      setError('Unable to create account right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Enter your email address first so we know where to send it.');
      return;
    }
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      const { error: resendError } = await client.auth.resend({
        type: 'signup',
        email: trimmedEmail,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      if (resendError) {
        setError(mapAuthError(resendError.message));
      } else {
        setNotice(`Verification email re-sent to ${trimmedEmail}.`);
      }
    } catch {
      setError('Could not resend verification email. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your account email address.');
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await client.auth.resetPasswordForEmail(
        trimmedEmail,
        {
          redirectTo: window.location.origin,
        }
      );
      if (resetError) {
        setError(mapAuthError(resetError.message));
      } else {
        setNotice(
          `If an account exists for ${trimmedEmail}, a password reset link has been sent.`
        );
      }
    } catch {
      setError('Unable to send password reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await client.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(mapAuthError(updateError.message));
      } else {
        setPassword('');
        setConfirmPassword('');
        onPasswordUpdated?.();
      }
    } catch {
      setError('Unable to update password. Please request a new reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-4 sm:my-8 bg-[#161E2A] border border-slate-800/90 rounded-xl p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="text-xs font-mono text-[#6EA3A7]">
          TIAKI_LEARN Account
        </div>
        <h1 className="text-2xl font-semibold text-slate-100">
          {mode === 'login' && 'Sign in to Terminal'}
          {mode === 'signup' && 'Create Learner Account'}
          {mode === 'forgot' && 'Reset Password'}
          {mode === 'verify_pending' && 'Verify Your Email'}
          {mode === 'update_password' && 'Set New Password'}
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          {mode === 'login' &&
            'Access the historical stock market simulator with your account.'}
          {mode === 'signup' &&
            'Register with your email and verify your address to begin.'}
          {mode === 'forgot' &&
            'Enter your email address to receive a password reset link.'}
          {mode === 'verify_pending' &&
            'Open the confirmation link sent to your inbox, then sign in.'}
          {mode === 'update_password' &&
            'Choose a new password for your TIAKI_LEARN account.'}
        </p>
      </div>

      {/* Mode Switcher Tabs for Login / Sign Up */}
      {(mode === 'login' || mode === 'signup') && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F141C] border border-slate-800/80 rounded-lg">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-slate-800 text-[#7BB1B4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-slate-800 text-[#7BB1B4]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign Up
          </button>
        </div>
      )}

      {/* Feedback Alerts */}
      {error && (
        <div
          role="alert"
          className="bg-[#291B1F] border border-[#4A2B31] rounded-lg p-3.5 text-xs text-[#DFA0A5] flex items-start gap-2.5 leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 text-[#CC7B82] shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1">
            <div>{error}</div>
            {needsVerificationHelp && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="inline-flex items-center gap-1.5 text-[#7BB1B4] hover:text-[#A4CDCF] font-medium underline cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`}
                />
                <span>
                  {resending ? 'Resending...' : 'Resend verification email'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="bg-[#172B23] border border-[#264739] rounded-lg p-3.5 text-xs text-[#9BC7AE] flex items-start gap-2.5 leading-relaxed"
        >
          <CheckCircle2 className="w-4 h-4 text-[#68AD87] shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Login Form */}
      {mode === 'login' && (
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-slate-300"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-xs text-[#6EA3A7] hover:text-[#96C2C4] transition-colors cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-60 text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>{loading ? 'Signing In...' : 'Sign In'}</span>
            {!loading && <ArrowRight className="w-4 h-4 shrink-0" />}
          </button>
        </form>
      )}

      {/* Sign Up Form */}
      {mode === 'signup' && (
        <form onSubmit={handleSignUp} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="signup-email"
              className="block text-xs font-medium text-slate-300"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-password"
              className="block text-xs font-medium text-slate-300"
            >
              Password (minimum 6 characters)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-confirm"
              className="block text-xs font-medium text-slate-300"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-lg bg-[#2C6B52] hover:bg-[#357D60] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
            {!loading && <ArrowRight className="w-4 h-4 shrink-0" />}
          </button>
        </form>
      )}

      {/* Email Verification Pending View */}
      {mode === 'verify_pending' && (
        <div className="space-y-4">
          <div className="bg-[#0F141C] border border-slate-800 rounded-lg p-4 text-xs text-slate-300 space-y-1.5 leading-relaxed">
            <div>
              Verification sent to{' '}
              <span className="font-mono text-[#7BB1B4]">{email}</span>
            </div>
            <div className="text-slate-400">
              Click the link in your email to verify your account. Once
              verified, you will be signed in automatically or can return to
              Sign In.
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="w-full flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-100 border border-slate-700 text-sm font-medium transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${resending ? 'animate-spin' : ''}`}
              />
              <span>
                {resending ? 'Resending...' : 'Resend Verification Email'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full py-2 text-xs font-medium text-[#6EA3A7] hover:text-[#96C2C4] transition-colors cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      )}

      {/* Forgot Password Form */}
      {mode === 'forgot' && (
        <form onSubmit={handleForgotPassword} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="block text-xs font-medium text-slate-300"
            >
              Account Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-60 text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>{loading ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
          </button>

          <button
            type="button"
            onClick={() => switchMode('login')}
            className="w-full py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            Back to Sign In
          </button>
        </form>
      )}

      {/* Password Recovery Update Form */}
      {mode === 'update_password' && (
        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="new-password"
              className="block text-xs font-medium text-slate-300"
            >
              New Password (minimum 6 characters)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-new-password"
              className="block text-xs font-medium text-slate-300"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="confirm-new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0F141C] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#538F94]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-lg bg-[#2B6E73] hover:bg-[#348086] disabled:opacity-60 text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>{loading ? 'Updating Password...' : 'Save New Password'}</span>
          </button>
        </form>
      )}

      {/* Optional Guest Entry Footer */}
      {onContinueAsGuest && mode !== 'update_password' && (
        <div className="pt-4 border-t border-slate-800/80 text-center">
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            Continue as Guest (Local Session Only)
          </button>
        </div>
      )}
    </div>
  );
};
