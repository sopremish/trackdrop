import { Layers } from 'lucide-react';
import type { AuthStatus } from '../../../lib/types';
import { GoogleGMark } from './TrackDropLogo';

interface FooterProps {
  playlistCount: number;
  authStatus: AuthStatus;
  version: string;
}

export function Footer({ playlistCount, authStatus, version }: FooterProps) {
  const connectionText = !authStatus.isConfigured
    ? 'Setup required'
    : authStatus.isConnected
      ? 'Google connected'
      : 'Not connected';

  const syncedText = authStatus.isConnected
    ? `${playlistCount} ${playlistCount === 1 ? 'playlist' : 'playlists'}`
    : 'No playlists synced';

  return (
    <footer className="flex items-center justify-between border-t border-[#41343D] bg-[#171416] px-3.5 py-2 text-[11px] text-[#B9AEB5]">
      <span className="inline-flex items-center gap-1.5">
        <Layers className="h-3 w-3 text-[#927482]" />
        <span>{syncedText}</span>
      </span>

      <span className="inline-flex items-center gap-1.5">
        <GoogleGMark size={11} />
        <span>{connectionText}</span>
      </span>

      <span className="font-mono text-[10px] text-[#B9AEB5]/85">v{version}</span>
    </footer>
  );
}
