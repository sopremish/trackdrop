import {
  AlertCircle,
  Disc3,
  ExternalLink,
  Pause,
  Play,
  RefreshCw,
  Repeat,
} from 'lucide-react';
import { useState } from 'react';
import type { TabTrackSnapshot, TrackResolutionState } from '../../../lib/types';
import { VinylSleeveIllustration } from './TrackDropLogo';

interface NowPlayingCardProps {
  resolution: TrackResolutionState;
  isDetecting: boolean;
  onRefreshTrack: () => void;
  onSelectSourceTab: (tabId: number) => void;
}

function openYouTubeMusic() {
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    chrome.tabs.create({ url: 'https://music.youtube.com' });
  } else {
    window.open('https://music.youtube.com', '_blank', 'noopener,noreferrer');
  }
}

function TornPaperEdge({ fill = '#171416' }: { fill?: string }) {
  return (
    <svg
      viewBox="0 0 360 10"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block h-[9px] w-full"
    >
      <path
        d="M0 10 L0 6 Q 14 2, 28 6 T 58 5 T 88 7 T 118 4 T 148 6 T 178 3 T 208 6 T 238 5 T 268 7 T 298 4 T 328 6 T 360 5 L360 10 Z"
        fill={fill}
      />
    </svg>
  );
}

export function NowPlayingCard({
  resolution,
  isDetecting,
  onRefreshTrack,
  onSelectSourceTab,
}: NowPlayingCardProps) {
  const [showSwitcher, setShowSwitcher] = useState(false);

  if (resolution.kind === 'ambiguous') {
    return (
      <section className="relative overflow-hidden bg-[#3B2932]">
        <div className="px-3.5 pt-3 pb-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F2E4D3]">
              <AlertCircle className="h-3.5 w-3.5 text-[#C17C68]" />
              <span>Multiple YouTube Music tabs active</span>
            </div>
            <button
              type="button"
              onClick={onRefreshTrack}
              disabled={isDetecting}
              aria-label="Refresh track detection"
              className="rounded-md p-1 text-[#F2E4D3]/75 transition-colors hover:bg-[#211B20]/60 hover:text-[#F2E4D3] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isDetecting ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
          <p className="mb-2 text-[11px] text-[#B9AEB5]">{resolution.reason}</p>
          <div className="space-y-1.5">
            {resolution.candidates.map((candidate) => (
              <button
                key={candidate.tabId}
                type="button"
                onClick={() => onSelectSourceTab(candidate.tabId)}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#41343D] bg-[#211B20]/90 px-2.5 py-2 text-left transition-colors hover:border-[#927482] hover:bg-[#30242D]"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-[#F2E4D3]">
                    {candidate.track?.title}
                  </p>
                  <p className="truncate text-[11px] text-[#B9AEB5]">
                    {candidate.track?.artist}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[#41343D] bg-[#171416] px-2 py-0.5 text-[10px] font-medium text-[#B9AEB5]">
                  {candidate.track?.isPlaying ? 'Playing' : 'Paused'}
                </span>
              </button>
            ))}
          </div>
        </div>
        <TornPaperEdge />
      </section>
    );
  }

  if (resolution.kind === 'unavailable') {
    const isDiagnostic =
      resolution.reason === 'missing_video_id' ||
      resolution.reason === 'missing_metadata' ||
      resolution.reason === 'unreachable';

    return (
      <section className="relative overflow-hidden bg-gradient-to-b from-[#30242D] to-[#241B21]">
        <div className="flex items-center gap-3 px-3.5 pt-3 pb-2.5">
          <VinylSleeveIllustration />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p
                  className={`font-editorial text-[14px] font-bold leading-snug ${
                    isDiagnostic ? 'text-[#C17C68]' : 'text-[#F2E4D3]'
                  }`}
                >
                  {isDiagnostic ? 'Track unavailable' : 'No track playing'}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#B9AEB5]">
                  {isDiagnostic
                    ? resolution.message
                    : 'Open YouTube Music and play something you love.'}
                </p>
              </div>

              <button
                type="button"
                onClick={onRefreshTrack}
                disabled={isDetecting}
                title="Refresh track detection"
                aria-label="Refresh track detection"
                className="shrink-0 rounded-md p-1 text-[#B9AEB5] transition-colors hover:bg-[#30242D] hover:text-[#F2E4D3] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isDetecting ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={openYouTubeMusic}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#795663]/70 bg-[#211B20] px-2.5 py-1 text-[11px] font-medium text-[#F2E4D3] transition-colors hover:border-[#F2E4D3]/60 hover:bg-[#30242D]"
            >
              Open YouTube Music
              <ExternalLink className="h-3 w-3 text-[#C17C68]" />
            </button>
          </div>
        </div>
        <TornPaperEdge />
      </section>
    );
  }

  const { selected, candidates } = resolution;
  const track = selected.track!;

  return (
    <section className="group/nowplaying relative overflow-hidden bg-gradient-to-br from-[#4D343F] via-[#3A2730] to-[#2B1E25]">
      {/* Restrained decorative vinyl record peeking behind the right side */}
      <svg
        width="104"
        height="104"
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -right-7 opacity-35"
      >
        <circle cx="50" cy="50" r="46" fill="#171416" stroke="#927482" strokeOpacity="0.4" strokeWidth="1" />
        <circle cx="50" cy="50" r="36" fill="none" stroke="#927482" strokeOpacity="0.35" strokeWidth="0.9" />
        <circle cx="50" cy="50" r="26" fill="none" stroke="#927482" strokeOpacity="0.3" strokeWidth="0.9" />
        <circle cx="50" cy="50" r="14" fill="#C17C68" fillOpacity="0.7" />
        <circle cx="50" cy="50" r="4" fill="#171416" />
      </svg>

      <div className="relative z-10 px-3.5 pt-3 pb-2.5">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#F2E4D3]/20 bg-[#211B20]">
            {track.thumbnailUrl ? (
              <img
                src={track.thumbnailUrl}
                alt={`${track.title} artwork`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover/nowplaying:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#B9AEB5]">
                <Disc3 className="h-6 w-6" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p
                className="truncate text-[15px] font-semibold leading-tight text-[#F2E4D3]"
                title={track.title}
              >
                {track.title}
              </p>
              <button
                type="button"
                onClick={onRefreshTrack}
                disabled={isDetecting}
                title="Re-check current track"
                aria-label="Re-check current track"
                className="shrink-0 rounded-md p-1 text-[#F2E4D3]/70 transition-colors hover:bg-[#211B20]/50 hover:text-[#F2E4D3] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${isDetecting ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            <p
              className="mt-0.5 truncate text-[12px] text-[#F2E4D3]/80"
              title={track.artist}
            >
              {track.artist}
            </p>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#C17C68] text-[#171416]">
                  <Play className="ml-[1px] h-2 w-2 fill-current" />
                </span>
                <span className="text-[11px] font-medium text-[#F2E4D3]/85">
                  YouTube Music
                </span>
                <span className="text-[#927482]">•</span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                    track.isPlaying ? 'text-[#82A68D]' : 'text-[#B9AEB5]'
                  }`}
                >
                  {track.isPlaying ? (
                    <>
                      <span className="inline-flex items-end gap-[1.5px]" aria-hidden="true">
                        <span className="h-2 w-[2px] rounded-full bg-[#82A68D]" />
                        <span className="h-2.5 w-[2px] rounded-full bg-[#82A68D]" />
                        <span className="h-1.5 w-[2px] rounded-full bg-[#82A68D]" />
                      </span>
                      Playing
                    </>
                  ) : (
                    <>
                      <Pause className="h-2.5 w-2.5" />
                      Paused
                    </>
                  )}
                </span>
              </div>

              {candidates.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowSwitcher((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#F2E4D3]/20 bg-[#211B20]/70 px-2 py-0.5 text-[10px] font-medium text-[#F2E4D3] hover:border-[#F2E4D3]/45"
                  title="Switch YouTube Music tab"
                >
                  <Repeat className="h-2.5 w-2.5" />
                  {candidates.length} tabs
                </button>
              )}
            </div>
          </div>
        </div>

        {showSwitcher && candidates.length > 1 && (
          <div className="mt-2.5 space-y-1 border-t border-[#F2E4D3]/15 pt-2">
            {candidates.map((cand: TabTrackSnapshot) => {
              const isActive = cand.tabId === selected.tabId;
              return (
                <button
                  key={cand.tabId}
                  type="button"
                  onClick={() => {
                    onSelectSourceTab(cand.tabId);
                    setShowSwitcher(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-[11px] transition-colors ${
                    isActive
                      ? 'bg-[#211B20]/90 text-[#F2E4D3]'
                      : 'text-[#F2E4D3]/75 hover:bg-[#211B20]/60 hover:text-[#F2E4D3]'
                  }`}
                >
                  <span className="truncate pr-2">
                    {cand.track?.title} — {cand.track?.artist}
                  </span>
                  <span className="shrink-0 text-[10px] text-[#B9AEB5]">
                    {isActive ? 'Selected' : cand.track?.isPlaying ? 'Playing' : 'Paused'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <TornPaperEdge />
    </section>
  );
}
