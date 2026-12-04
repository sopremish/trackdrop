import { Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type { AuthStatus } from '../../../lib/types';
import { GoogleGMark, TrackDropLogo } from './TrackDropLogo';

interface SettingsPanelProps {
  authStatus: AuthStatus;
  version: string;
  isBusy: boolean;
  onRefreshPlaylists: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function SettingsPanel({
  authStatus,
  version,
  isBusy,
  onRefreshPlaylists,
  onConnect,
  onDisconnect,
}: SettingsPanelProps) {
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const connectionText = !authStatus.isConfigured
    ? 'OAuth Client ID not configured'
    : authStatus.isConnected
      ? 'Connected to Google'
      : 'Disconnected';

  return (
    <section className="td-animate-in flex flex-1 flex-col gap-3 bg-[#171416] p-3.5">
      <div className="rounded-xl border border-[#41343D] bg-[#211B20] p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#B9AEB5]">
            Google Account
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              authStatus.isConnected
                ? 'border-[#82A68D]/40 bg-[#82A68D]/10 text-[#82A68D]'
                : 'border-[#41343D] bg-[#171416] text-[#B9AEB5]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                authStatus.isConnected ? 'bg-[#82A68D]' : 'bg-[#B9AEB5]/60'
              }`}
            />
            {authStatus.isConnected ? 'Active' : 'Offline'}
          </span>
        </div>

        <p className="mt-1.5 text-[13px] font-medium text-[#F2E4D3]">
          {connectionText}
        </p>

        <div className="mt-3 flex flex-col gap-2">
          {authStatus.isConnected ? (
            <>
              <button
                type="button"
                onClick={onRefreshPlaylists}
                disabled={isBusy}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#41343D] bg-[#30242D] px-3 py-2 text-[12px] font-medium text-[#F2E4D3] transition-colors hover:border-[#927482] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`}
                />
                Refresh playlists
              </button>

              {!confirmDisconnect ? (
                <button
                  type="button"
                  onClick={() => setConfirmDisconnect(true)}
                  disabled={isBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#C17C68]/40 bg-[#C17C68]/10 px-3 py-2 text-[12px] font-medium text-[#C17C68] transition-colors hover:bg-[#C17C68]/20 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect Google
                </button>
              ) : (
                <div className="rounded-lg border border-[#C17C68]/45 bg-[#171416] p-2.5">
                  <p className="text-[11px] text-[#F2E4D3]">
                    Disconnect your Google account and clear cached playlists?
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDisconnect(false);
                        onDisconnect();
                      }}
                      disabled={isBusy}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#C17C68] px-2.5 py-1.5 text-[11px] font-semibold text-[#171416] transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        'Confirm disconnect'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDisconnect(false)}
                      disabled={isBusy}
                      className="rounded-md border border-[#41343D] bg-[#211B20] px-2.5 py-1.5 text-[11px] font-medium text-[#B9AEB5] hover:text-[#F2E4D3]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              disabled={isBusy || !authStatus.isConfigured}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F2E4D3] px-3 py-2 text-[12px] font-semibold text-[#171416] transition-colors hover:bg-[#E7D5C0] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <GoogleGMark size={14} />
              Connect Google
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#41343D] bg-[#211B20] p-3.5">
        <div className="flex items-center gap-2">
          <TrackDropLogo size={20} />
          <h2 className="font-editorial text-[14px] font-bold text-[#F2E4D3]">
            About TrackDrop
          </h2>
        </div>

        <p className="mt-2 text-[12px] leading-relaxed text-[#B9AEB5]">
          <span className="font-medium text-[#F2E4D3]">
            Hear it. Pick it. Save it.
          </span>{' '}
          TrackDrop detects the active song in YouTube Music and drops it into
          your personal YouTube playlists using the official YouTube Data API.
        </p>

        <div className="mt-3 flex items-center justify-between border-t border-[#41343D] pt-2.5 text-[11px]">
          <span className="text-[#B9AEB5]">Application version</span>
          <span className="font-mono text-[#F2E4D3]">v{version}</span>
        </div>
      </div>
    </section>
  );
}
