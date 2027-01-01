import { Lock, ShieldCheck, LogOut } from 'lucide-react';
import { ClearScopeLogo } from './ClearScopeLogo';

interface LockScreenOverlayProps {
  locked: boolean;
  userEmail?: string | null;
  onUnlock: () => void;
  onSignOut?: () => void;
}

export function LockScreenOverlay({
  locked,
  userEmail,
  onUnlock,
  onSignOut,
}: LockScreenOverlayProps) {
  if (!locked) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#040710]/90 p-6 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Workspace locked"
    >
      <div className="cs-glass cs-view-enter w-full max-w-sm rounded-2xl border border-[#00D9F5]/40 p-7 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex justify-center">
          <ClearScopeLogo size={38} showText={false} />
        </div>
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00D9F5]/14 text-[var(--accent-cyan)]">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Workspace Locked
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          {userEmail
            ? `Protected session for ${userEmail}. Resume to view your saved briefs.`
            : 'Session paused for privacy. Resume when you are ready to continue.'}
        </p>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={onUnlock}
            className="cs-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Unlock Workspace
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="cs-btn-ghost inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
