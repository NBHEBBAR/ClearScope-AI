import { useState } from 'react';
import { Cloud, Lock, ShieldCheck, History, X, Loader2 } from 'lucide-react';
import { ClearScopeLogo } from './ClearScopeLogo';
import { extractAuthErrorMessage } from '../core/security';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
}

const BENEFITS = [
  {
    icon: Cloud,
    title: 'Private Cloud Save',
    desc: 'Keep every project, requirement, conflict decision, and brief synced across devices.',
  },
  {
    icon: Lock,
    title: 'Strict Owner Isolation',
    desc: 'Database rules verify your identity so only your signed-in account can read or edit your files.',
  },
  {
    icon: ShieldCheck,
    title: 'Security Protections',
    desc: 'Sync your PII redaction, injection guard, and idle auto-lock settings everywhere.',
  },
  {
    icon: History,
    title: 'Append-Only Audit Log',
    desc: 'Review timestamped sign-in, sync, export, and protection events in your Security Center.',
  },
];

export function AuthModal({ open, onClose, onGoogleSignIn }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      setError(extractAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={loading ? undefined : onClose}
      />
      <div className="cs-glass cs-view-enter relative z-10 w-full max-w-md rounded-2xl border border-[#00D9F5]/35 p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close sign in modal"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-white/10 hover:text-[var(--text-primary)] disabled:opacity-40"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center">
          <ClearScopeLogo size={42} showText={false} />
          <h2
            id="auth-modal-title"
            className="font-display mt-4 text-2xl font-bold tracking-tight text-[var(--text-primary)]"
          >
            Sign in to save your work
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Connect your Google account to unlock private cloud storage and account security features.
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#00D9F5]/12 text-[var(--accent-cyan)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#FB7185]/45 bg-[#FB7185]/10 px-3.5 py-2.5 text-xs text-[#FB7185]"
          >
            {error}
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={handleSignIn}
            disabled={loading}
            className="cs-btn-primary flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Connecting account...
              </>
            ) : (
              <>
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="cs-btn-ghost w-full rounded-xl px-4 py-2.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            Continue in local mode
          </button>
        </div>
      </div>
    </div>
  );
}
