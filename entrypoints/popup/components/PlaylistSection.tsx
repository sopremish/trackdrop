import {
  AlertCircle,
  Check,
  ListMusic,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { filterPlaylists } from '../../../lib/youtube/youtubeApi';
import type { YouTubePlaylist } from '../../../lib/types';

export interface FeedbackBannerState {
  kind: 'success' | 'info' | 'error';
  title: string;
  detail?: string;
  retryPlaylist?: YouTubePlaylist;
  reconnectRequired?: boolean;
}

interface PlaylistSectionProps {
  playlists: YouTubePlaylist[];
  isLoadingPlaylists: boolean;
  playlistsError: string | null;
  canAddTrack: boolean;
  pendingPlaylistId: string | null;
  failedPlaylistId: string | null;
  savedPlaylistIdsForTrack: Set<string>;
  feedback: FeedbackBannerState | null;
  onDismissFeedback: () => void;
  onRefreshPlaylists: () => void;
  onSelectPlaylist: (playlist: YouTubePlaylist) => void;
  onReconnect: () => void;
}

function PlaylistSkeletonRows() {
  return (
    <div className="space-y-1.5 px-1.5 py-1" aria-label="Loading playlists">
      {[0, 1, 2, 3, 4].map((idx) => (
        <div
          key={idx}
          className="flex animate-pulse items-center gap-2.5 rounded-xl bg-[#211B20]/70 px-2.5 py-2"
        >
          <div className="h-10 w-10 shrink-0 rounded-lg bg-[#30242D]" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="h-3 w-3/5 rounded bg-[#30242D]" />
            <div className="h-2.5 w-1/4 rounded bg-[#30242D]/80" />
          </div>
          <div className="h-7 w-7 shrink-0 rounded-full bg-[#30242D]" />
        </div>
      ))}
    </div>
  );
}

export function PlaylistSection({
  playlists,
  isLoadingPlaylists,
  playlistsError,
  canAddTrack,
  pendingPlaylistId,
  failedPlaylistId,
  savedPlaylistIdsForTrack,
  feedback,
  onDismissFeedback,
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
    <section className="flex min-h-0 flex-1 flex-col bg-[#171416]">
      {/* Restrained decorative handwritten prompt */}
      <div className="flex items-center justify-between px-3.5 pt-1.5 pb-1.5">
        <div className="flex items-center gap-1.5">
          <span className="font-handwritten inline-block -rotate-1 rounded-sm bg-[#F2E4D3] px-2.5 py-0.5 text-[12px] font-semibold leading-tight text-[#171416]">
            Drop it into a playlist
          </span>
          <svg
            width="18"
            height="14"
            viewBox="0 0 22 16"
            fill="none"
            aria-hidden="true"
            className="mt-1 text-[#C17C68]"
          >
            <path
              d="M2 3 C 10 2, 16 6, 17 13 M 13 10.5 L 17.2 13.8 L 20 9.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <span className="text-[10px] font-medium uppercase tracking-wider text-[#B9AEB5]/75">
          {playlists.length > 0 ? `${playlists.length} total` : ''}
        </span>
      </div>

      {/* Search bar + Refresh */}
      <div className="flex items-center gap-2 px-3.5 pb-2">
        <div className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#B9AEB5]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a playlist..."
            aria-label="Find a playlist"
            className="w-full rounded-lg border border-[#41343D] bg-[#211B20] py-1.5 pr-7 pl-8 text-[12px] text-[#F2E4D3] placeholder-[#B9AEB5]/75 outline-none transition-colors focus:border-[#927482]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear playlist filter"
              className="absolute right-2 text-[#B9AEB5] hover:text-[#F2E4D3]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onRefreshPlaylists}
          disabled={isLoadingPlaylists}
          title="Refresh playlists"
          aria-label="Refresh playlists"
          className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-lg border border-[#41343D] bg-[#211B20] text-[#B9AEB5] transition-colors hover:border-[#927482] hover:text-[#F2E4D3] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoadingPlaylists ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      {/* Toast / Inline feedback */}
      {feedback && (
        <div
          role="status"
          className={`td-animate-in mx-3.5 mb-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 ${
            feedback.kind === 'success'
              ? 'border-[#82A68D]/45 bg-[#202923] text-[#F2E4D3]'
              : feedback.kind === 'info'
                ? 'border-[#927482]/55 bg-[#251E24] text-[#F2E4D3]'
                : 'border-[#C17C68]/55 bg-[#2B1D20] text-[#F2E4D3]'
          }`}
        >
          <div className="flex min-w-0 items-start gap-2">
            {feedback.kind === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C17C68]" />
            ) : (
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                  feedback.kind === 'success'
                    ? 'bg-[#82A68D] text-[#171416]'
                    : 'bg-[#795663] text-[#F2E4D3]'
                }`}
              >
                <Check className="h-2.5 w-2.5 stroke-[2.7]" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold leading-tight">
                {feedback.title}
              </p>
              {feedback.detail && (
                <p className="mt-0.5 truncate text-[11px] text-[#B9AEB5]">
                  {feedback.detail}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {feedback.retryPlaylist && (
              <button
                type="button"
                onClick={() => onSelectPlaylist(feedback.retryPlaylist!)}
                className="rounded-md border border-[#C17C68]/50 bg-[#30242D] px-2 py-0.5 text-[10px] font-semibold text-[#F2E4D3] transition-colors hover:border-[#F2E4D3]"
              >
                Retry
              </button>
            )}

            {feedback.reconnectRequired && (
              <button
                type="button"
                onClick={onReconnect}
                className="rounded-md border border-[#C17C68]/50 bg-[#30242D] px-2 py-0.5 text-[10px] font-semibold text-[#F2E4D3] transition-colors hover:border-[#F2E4D3]"
              >
                Reconnect
              </button>
            )}

            <button
              type="button"
              onClick={onDismissFeedback}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#B9AEB5] hover:text-[#F2E4D3]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Playlist collection */}
      <div className="trackdrop-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {isLoadingPlaylists && playlists.length === 0 ? (
          <PlaylistSkeletonRows />
        ) : playlistsError && playlists.length === 0 ? (
          <div className="mx-1.5 my-4 rounded-xl border border-[#C17C68]/40 bg-[#211B20] p-3.5 text-center">
            <p className="text-[12px] text-[#C17C68]">{playlistsError}</p>
            <button
              type="button"
              onClick={onRefreshPlaylists}
              className="mt-2.5 rounded-full border border-[#41343D] bg-[#30242D] px-3.5 py-1 text-[11px] font-medium text-[#F2E4D3] transition-colors hover:border-[#927482]"
            >
              Retry
            </button>
          </div>
        ) : playlists.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="font-editorial text-[14px] font-semibold text-[#F2E4D3]">
              No playlists found
            </p>
            <p className="mt-1 text-[11px] text-[#B9AEB5]">
              Create a playlist on YouTube or YouTube Music, then refresh.
            </p>
          </div>
        ) : visiblePlaylists.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="text-[12px] text-[#B9AEB5]">
              No playlists match &ldquo;{query.trim()}&rdquo;
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#41343D]/40">
            {visiblePlaylists.map((playlist) => {
              const isPending = pendingPlaylistId === playlist.id;
              const isSaved = savedPlaylistIdsForTrack.has(playlist.id);
              const isFailed = failedPlaylistId === playlist.id;
              const isDisabled = !canAddTrack || pendingPlaylistId !== null;

              const actionLabel = isSaved
                ? `Saved to ${playlist.title}`
                : isPending
                  ? `Adding to ${playlist.title}`
                  : isFailed
                    ? `Retry adding to ${playlist.title}`
                    : `Add to ${playlist.title}`;

              return (
                <li key={playlist.id} className="py-0.5">
                  <button
                    type="button"
                    disabled={isDisabled}
                    aria-label={actionLabel}
                    onClick={() => onSelectPlaylist(playlist)}
                    className={`group flex w-full items-center gap-2.5 rounded-xl border border-transparent px-2 py-1.5 text-left transition-colors ${
                      isSaved
                        ? 'bg-[#211B20]/70 hover:border-[#82A68D]/35 hover:bg-[#30242D]/80'
                        : 'hover:border-[#795663]/45 hover:bg-[#30242D]/85'
                    } disabled:cursor-not-allowed disabled:opacity-55`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#41343D] bg-[#211B20]">
                      {playlist.thumbnailUrl ? (
                        <img
                          src={playlist.thumbnailUrl}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#927482]">
                          <ListMusic className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[#F2E4D3]">
                        {playlist.title}
                      </p>
                      <p className="text-[11px] text-[#B9AEB5]">
                        {playlist.itemCount}{' '}
                        {playlist.itemCount === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-150 group-active:scale-95 ${
                        isPending
                          ? 'border-[#C17C68] bg-[#30242D] text-[#C17C68]'
                          : isSaved
                            ? 'border-[#82A68D]/65 bg-[#82A68D]/20 text-[#82A68D]'
                            : isFailed
                              ? 'border-[#C17C68]/70 bg-[#C17C68]/15 text-[#C17C68] group-hover:bg-[#C17C68] group-hover:text-[#171416]'
                              : 'border-[#927482]/60 bg-[#211B20] text-[#F2E4D3] group-hover:border-[#F2E4D3] group-hover:bg-[#F2E4D3] group-hover:text-[#171416]'
                      }`}
                    >
                      {isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isSaved ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : isFailed ? (
                        <RotateCcw className="h-3.5 w-3.5" />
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
