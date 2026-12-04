import type { AuthStatus } from '../../../lib/types';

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
    <footer className="flex items-center justify-between border-t border-[#2A2B31] bg-[#101113] px-3.5 py-2 text-[10px] text-[#686A73]">
      <span>{syncedText}</span>
      <span>{connectionText}</span>
      <span className="font-mono">v{version}</span>
    </footer>
  );
}
