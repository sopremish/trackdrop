import {
  AlertCircle,
  Check,
  ListMusic,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { filterPlaylists } from '../../../lib/youtube/youtubeApi';
import type { YouTubePlaylist } from '../../../lib/types';

export interface FeedbackBannerState {
  kind: 'success' | 'info' | 'error';
  message: string;
  retryPlaylist?: YouTubePlaylist;
  reconnectRequired?: boolean;
}

interface PlaylistSectionProps {
  playlists: YouTubePlaylist[];
  isLoadingPlaylists: boolean;
  playlistsError: string | null;
  canAddTrack: boolean;
  pendingPlaylistId: string | null;
  savedPlaylistIdsForTrack: Set<string>;
  feedback: FeedbackBannerState | null;
  onRefreshPlaylists: () => void;
  onSelectPlaylist: (playlist: YouTubePlaylist) => void;
  onReconnect: () => void;
}

export function PlaylistSection({
  playlists,
  isLoadingPlaylists,
  playlistsError,
  canAddTrack,
  pendingPlaylistId,
  savedPlaylistIdsForTrack,
  feedback,
  onRefreshPlaylists,
  onSelectPlaylist,
  onReconnect,
}: PlaylistSectionProps) {
  const [query, setQuery] = useState('');

  const visiblePlaylists = useMemo(
    () => filterPlaylists(playlists, query),
    [playlists, query],
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col bg-[#101113]">
      <div className="flex items-center justify-between px-3.5 pt-3 pb-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#92939B]">
          Choose a playlist
        </h2>
        <button
          type="button"
          onClick={onRefreshPlaylists}
          disabled={isLoadingPlaylists}
          title="Refresh playlists"
          aria-label="Refresh playlists"
          className="rounded p-1 text-[#92939B] transition-colors hover:bg-[#17181B] hover:text-[#F4F4F5] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoadingPlaylists ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      <div className="px-3.5 pb-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#686A73]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter playlists..."
            aria-label="Filter playlists"
            className="w-full rounded-md border border-[#2A2B31] bg-[#17181B] py-1.5 pr-7 pl-8 text-[12px] text-[#F4F4F5] placeholder-[#686A73] outline-none transition-colors focus:border-[#A995FF]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear playlist filter"
              className="absolute right-2 text-[#686A73] hover:text-[#F4F4F5]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mx-3.5 mb-2 flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-[11px] ${
            feedback.kind === 'success'
              ? 'border-[#65D69A]/30 bg-[#65D69A]/10 text-[#65D69A]'
              : feedback.kind === 'info'
                ? 'border-[#A995FF]/35 bg-[#A995FF]/10 text-[#F4F4F5]'
                : 'border-[#F08080]/30 bg-[#F08080]/10 text-[#F08080]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {feedback.kind === 'error' ? (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#65D69A]" />
            )}
            <span className="truncate">{feedback.message}</span>
          </div>

          {feedback.retryPlaylist && (
            <button
              type="button"
              onClick={() => onSelectPlaylist(feedback.retryPlaylist!)}
              className="shrink-0 rounded border border-[#F08080]/40 px-2 py-0.5 text-[10px] font-medium text-[#F4F4F5] hover:bg-[#F08080]/20"
            >
              Retry
            </button>
          )}

          {feedback.reconnectRequired && (
            <button
              type="button"
              onClick={onReconnect}
              className="shrink-0 rounded border border-[#F08080]/40 px-2 py-0.5 text-[10px] font-medium text-[#F4F4F5] hover:bg-[#F08080]/20"
            >
              Reconnect
            </button>
          )}
        </div>
      )}

      <div className="trackdrop-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {isLoadingPlaylists && playlists.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-[#92939B]">
            <Loader2 className="h-5 w-5 animate-spin text-[#A995FF]" />
            <p className="text-[12px]">Loading your playlists...</p>
          </div>
        ) : playlistsError && playlists.length === 0 ? (
          <div className="mx-1.5 my-4 rounded-md border border-[#F08080]/30 bg-[#17181B] p-3 text-center">
            <p className="text-[12px] text-[#F08080]">{playlistsError}</p>
            <button
              type="button"
              onClick={onRefreshPlaylists}
              className="mt-2.5 rounded-md border border-[#2A2B31] bg-[#202126] px-3 py-1 text-[11px] font-medium text-[#F4F4F5] hover:border-[#A995FF]"
            >
              Retry
            </button>
          </div>
        ) : playlists.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="text-[12px] font-medium text-[#F4F4F5]">
              No playlists found
            </p>
            <p className="mt-1 text-[11px] text-[#92939B]">
              Create a playlist on YouTube or YouTube Music, then refresh.
            </p>
          </div>
        ) : visiblePlaylists.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="text-[12px] text-[#92939B]">
              No playlists match &ldquo;{query.trim()}&rdquo;
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {visiblePlaylists.map((playlist) => {
              const isPending = pendingPlaylistId === playlist.id;
              const isSaved = savedPlaylistIdsForTrack.has(playlist.id);
              const isDisabled = !canAddTrack || pendingPlaylistId !== null;

              return (
                <li key={playlist.id}>
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => onSelectPlaylist(playlist)}
                    className="group flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-[#17181B] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded border border-[#2A2B31] bg-[#202126]">
                      {playlist.thumbnailUrl ? (
                        <img
                          src={playlist.thumbnailUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#686A73]">
                          <ListMusic className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-[#F4F4F5]">
                        {playlist.title}
                      </p>
                      <p className="text-[11px] text-[#686A73]">
                        {playlist.itemCount}{' '}
                        {playlist.itemCount === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isSaved
                          ? 'border-[#65D69A]/35 bg-[#65D69A]/15 text-[#65D69A]'
                          : 'border-[#2A2B31] bg-[#17181B] text-[#92939B] group-hover:border-[#A995FF]/60 group-hover:text-[#F4F4F5]'
                      }`}
                    >
                      {isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A995FF]" />
                      ) : isSaved ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
