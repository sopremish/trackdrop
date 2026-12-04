import { Settings, X } from 'lucide-react';
import type { AuthStatus } from '../../../lib/types';

interface HeaderProps {
  authStatus: AuthStatus;
  showSettings: boolean;
  onToggleSettings: () => void;
}

export function TrackDropLogo() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="6"
        fill="#17181B"
        stroke="#2A2B31"
        strokeWidth="1.5"
      />
      <path
        d="M12 5.5C12 5.5 7.5 10.6 7.5 13.75C7.5 16.24 9.51 18.25 12 18.25C14.49 18.25 16.5 16.24 16.5 13.75C16.5 10.6 12 5.5 12 5.5Z"
        fill="#A995FF"
      />
      <circle cx="12" cy="13.8" r="1.9" fill="#101113" />
    </svg>
  );
}

export function Header({
  authStatus,
  showSettings,
  onToggleSettings,
}: HeaderProps) {
  const statusLabel = !authStatus.isConfigured
    ? 'Setup needed'
    : authStatus.isConnected
      ? 'Connected'
      : 'Disconnected';

  const dotColor = !authStatus.isConfigured
    ? 'bg-[#F08080]'
    : authStatus.isConnected
      ? 'bg-[#65D69A]'
      : 'bg-[#686A73]';

  return (
    <header className="flex items-center justify-between border-b border-[#2A2B31] bg-[#101113] px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        <TrackDropLogo />
        <span className="text-[13px] font-semibold tracking-tight text-[#F4F4F5]">
          TrackDrop
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-1.5 rounded-full border border-[#2A2B31] bg-[#17181B] px-2 py-0.5"
          title={`Google status: ${statusLabel}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
          <span className="text-[11px] font-medium text-[#92939B]">
            {statusLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleSettings}
          aria-label={showSettings ? 'Close settings' : 'Open settings'}
          title={showSettings ? 'Back to playlists' : 'Settings'}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[#92939B] transition-colors hover:border-[#2A2B31] hover:bg-[#17181B] hover:text-[#F4F4F5]"
        >
          {showSettings ? <X className="h-4 w-4" /> : <Settings className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
