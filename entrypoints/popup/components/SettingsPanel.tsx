import { Loader2, LogIn, LogOut, RefreshCw } from 'lucide-react';
import type { AuthStatus } from '../../../lib/types';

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
  const connectionText = !authStatus.isConfigured
    ? 'OAuth Client ID not configured'
    : authStatus.isConnected
      ? 'Connected to Google'
      : 'Disconnected';

  return (
    <section className="flex flex-1 flex-col gap-3 p-3.5">
      <div className="rounded-lg border border-[#2A2B31] bg-[#17181B] p-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#92939B]">
          Google Account
        </h2>
        <p className="mt-1.5 text-[12px] text-[#F4F4F5]">{connectionText}</p>

        <div className="mt-3 flex flex-col gap-2">
          {authStatus.isConnected ? (
            <>
              <button
                type="button"
                onClick={onRefreshPlaylists}
                disabled={isBusy}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#2A2B31] bg-[#202126] px-3 py-1.5 text-[12px] font-medium text-[#F4F4F5] transition-colors hover:border-[#A995FF]/60 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                Refresh playlists
              </button>

              <button
                type="button"
                onClick={onDisconnect}
                disabled={isBusy}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#F08080]/30 bg-[#F08080]/10 px-3 py-1.5 text-[12px] font-medium text-[#F08080] transition-colors hover:bg-[#F08080]/20 disabled:opacity-50"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                Disconnect Google
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              disabled={isBusy || !authStatus.isConfigured}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#A995FF] px-3 py-1.5 text-[12px] font-semibold text-[#101113] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <LogIn className="h-3.5 w-3.5" />
              Connect Google
            </button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-[#2A2B31] bg-[#17181B] p-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#92939B]">
          About TrackDrop
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-[#92939B]">
          Hear it. Pick it. Save it. TrackDrop detects the active song in
          YouTube Music and adds it to your personal YouTube playlists using the
          official YouTube Data API.
        </p>
        <div className="mt-2.5 flex items-center justify-between border-t border-[#2A2B31] pt-2 text-[11px]">
          <span className="text-[#686A73]">Application version</span>
          <span className="font-mono text-[#F4F4F5]">v{version}</span>
        </div>
      </div>
    </section>
  );
}
