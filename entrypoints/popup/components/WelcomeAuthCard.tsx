import { AlertTriangle, Check, Copy, Loader2, LogIn } from 'lucide-react';
import { useState } from 'react';
import type { AuthStatus } from '../../../lib/types';

interface WelcomeAuthCardProps {
  authStatus: AuthStatus;
  isConnecting: boolean;
  onConnect: () => void;
}

export function WelcomeAuthCard({
  authStatus,
  isConnecting,
  onConnect,
}: WelcomeAuthCardProps) {
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  const showRedirectHelper =
    Boolean(authStatus.redirectUrl) &&
    (!authStatus.isConfigured || authStatus.error?.code === 'web_client_needed');

  const handleCopyRedirect = async () => {
    if (!authStatus.redirectUrl) return;
    try {
      await navigator.clipboard.writeText(authStatus.redirectUrl);
      setCopiedRedirect(true);
      setTimeout(() => setCopiedRedirect(false), 1800);
    } catch {
      // Clipboard write may be unavailable in restricted contexts
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-center px-4 py-4">
      <div className="rounded-lg border border-[#2A2B31] bg-[#17181B] p-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#A995FF]">
          Hear it. Pick it. Save it.
        </p>
        <h1 className="mt-1.5 text-[15px] font-semibold text-[#F4F4F5]">
          Connect your Google account
        </h1>
        <p className="mt-1.5 text-[12px] leading-relaxed text-[#92939B]">
          TrackDrop uses the official YouTube Data API to list your personal
          playlists and save the current track with a single click.
        </p>

        {!authStatus.isConfigured && (
          <div className="mt-3 rounded-md border border-[#F08080]/30 bg-[#F08080]/10 p-2.5 text-[11px] leading-relaxed text-[#F08080]">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div>
                <p className="font-medium">OAuth Client ID not configured</p>
                <p className="mt-0.5 text-[#F4F4F5]/80">
                  Set <code className="text-[#F4F4F5]">WXT_GOOGLE_CLIENT_ID</code>{' '}
                  (Chrome) or{' '}
                  <code className="text-[#F4F4F5]">WXT_GOOGLE_WEB_CLIENT_ID</code>{' '}
                  (Comet / Brave / Edge) in{' '}
                  <code className="text-[#F4F4F5]">.env</code> following{' '}
                  <code className="text-[#F4F4F5]">docs/GOOGLE_SETUP.md</code> and
                  rebuild.
                </p>
              </div>
            </div>
          </div>
        )}

        {authStatus.isConfigured && authStatus.error && (
          <div className="mt-3 rounded-md border border-[#F08080]/30 bg-[#F08080]/10 p-2.5 text-[11px] leading-relaxed text-[#F08080]">
            {authStatus.error.message}
          </div>
        )}

        {showRedirectHelper && authStatus.redirectUrl && (
          <div className="mt-2.5 rounded-md border border-[#2A2B31] bg-[#202126] p-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-[#92939B]">
                Web OAuth Redirect URI (for Comet / Brave / Edge)
              </span>
              <button
                type="button"
                onClick={() => void handleCopyRedirect()}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#A995FF] hover:bg-[#17181B]"
              >
                {copiedRedirect ? (
                  <>
                    <Check className="h-2.5 w-2.5 text-[#65D69A]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-2.5 w-2.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p className="mt-1 break-all font-mono text-[10px] text-[#F4F4F5]">
              {authStatus.redirectUrl}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onConnect}
          disabled={isConnecting || !authStatus.isConfigured}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-[#A995FF] px-3.5 py-2 text-[12px] font-semibold text-[#101113] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isConnecting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Connecting Google...
            </>
          ) : (
            <>
              <LogIn className="h-3.5 w-3.5" />
              Connect Google
            </>
          )}
        </button>
      </div>
    </div>
  );
}
