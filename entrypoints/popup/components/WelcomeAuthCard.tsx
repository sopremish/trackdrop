import { AlertTriangle, Check, Copy, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { AuthStatus } from '../../../lib/types';
import { CassetteIllustration, GoogleGMark } from './TrackDropLogo';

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
    <div className="td-animate-in flex flex-1 flex-col justify-center bg-[#171416] px-4 py-4">
      <div className="rounded-xl border border-[#41343D] bg-[#211B20] p-4 text-center">
        <div className="mb-2.5 flex justify-center">
          <CassetteIllustration />
        </div>

        <h1 className="font-editorial text-[16px] font-bold text-[#F2E4D3]">
          Your playlists are waiting.
        </h1>
        <p className="mt-1 text-[12px] leading-relaxed text-[#B9AEB5]">
          Connect your Google account to start dropping songs into your
          playlists.
        </p>

        {!authStatus.isConfigured && (
          <div className="mt-3 rounded-lg border border-[#C17C68]/45 bg-[#30242D] p-2.5 text-left text-[11px] leading-relaxed text-[#F2E4D3]">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C17C68]" />
              <div>
                <p className="font-semibold text-[#C17C68]">
                  OAuth Client ID not configured
                </p>
                <p className="mt-0.5 text-[#B9AEB5]">
                  Set <code className="text-[#F2E4D3]">WXT_GOOGLE_CLIENT_ID</code>{' '}
                  (Chrome) or{' '}
                  <code className="text-[#F2E4D3]">WXT_GOOGLE_WEB_CLIENT_ID</code>{' '}
                  (Comet / Brave / Edge) in{' '}
                  <code className="text-[#F2E4D3]">.env</code> following{' '}
                  <code className="text-[#F2E4D3]">docs/GOOGLE_SETUP.md</code> and
                  rebuild.
                </p>
              </div>
            </div>
          </div>
        )}

        {authStatus.isConfigured && authStatus.error && (
          <div className="mt-3 rounded-lg border border-[#C17C68]/45 bg-[#30242D] p-2.5 text-left text-[11px] leading-relaxed text-[#C17C68]">
            {authStatus.error.message}
          </div>
        )}

        {showRedirectHelper && authStatus.redirectUrl && (
          <div className="mt-2.5 rounded-lg border border-[#41343D] bg-[#171416] p-2 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-[#B9AEB5]">
                Web OAuth Redirect URI (Comet / Brave / Edge)
              </span>
              <button
                type="button"
                onClick={() => void handleCopyRedirect()}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#F2E4D3] hover:bg-[#30242D]"
              >
                {copiedRedirect ? (
                  <>
                    <Check className="h-2.5 w-2.5 text-[#82A68D]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-2.5 w-2.5 text-[#C17C68]" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p className="mt-1 break-all font-mono text-[10px] text-[#F2E4D3]">
              {authStatus.redirectUrl}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onConnect}
          disabled={isConnecting || !authStatus.isConfigured}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#F2E4D3] px-4 py-2 text-[12px] font-semibold text-[#171416] transition-all hover:bg-[#E7D5C0] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isConnecting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#30242D]" />
              Connecting Google...
            </>
          ) : (
            <>
              <GoogleGMark size={14} />
              Connect Google
            </>
          )}
        </button>
      </div>
    </div>
  );
}
