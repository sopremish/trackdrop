import { Settings, X } from 'lucide-react';
import type { AuthStatus } from '../../../lib/types';
import { TrackDropLogo } from './TrackDropLogo';

interface HeaderProps {
  authStatus: AuthStatus;
  showSettings: boolean;
  onToggleSettings: () => void;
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
    ? 'bg-[#C17C68]'
    : authStatus.isConnected
      ? 'bg-[#82A68D]'
      : 'bg-[#B9AEB5]/60';

  const pillClasses =
    authStatus.isConfigured && authStatus.isConnected
      ? 'border-[#82A68D]/35 bg-[#82A68D]/10 text-[#F2E4D3]'
      : 'border-[#41343D] bg-[#211B20] text-[#B9AEB5]';

  return (
    <header className="flex items-center justify-between border-b border-[#41343D] bg-[#171416] px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        <TrackDropLogo size={25} />
        <span className="font-editorial text-[16px] font-bold tracking-tight text-[#F2E4D3]">
          TrackDrop
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <div
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${pillClasses}`}
          title={`Google status: ${statusLabel}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
          <span className="text-[11px] font-medium">{statusLabel}</span>
        </div>

        <button
          type="button"
          onClick={onToggleSettings}
          aria-label={showSettings ? 'Close settings' : 'Open settings'}
          title={showSettings ? 'Back to playlists' : 'Settings'}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#B9AEB5] transition-colors hover:border-[#41343D] hover:bg-[#211B20] hover:text-[#F2E4D3]"
        >
          {showSettings ? <X className="h-4 w-4" /> : <Settings className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
