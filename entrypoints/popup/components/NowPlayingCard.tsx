import { AlertCircle, Disc3, Pause, Play, RefreshCw, Repeat } from 'lucide-react';
import { useState } from 'react';
import type { TabTrackSnapshot, TrackResolutionState } from '../../../lib/types';

interface NowPlayingCardProps {
  resolution: TrackResolutionState;
  isDetecting: boolean;
  onRefreshTrack: () => void;
  onSelectSourceTab: (tabId: number) => void;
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
      <section className="border-b border-[#2A2B31] bg-[#17181B] px-3.5 py-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#A995FF]">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Choose active YouTube Music tab</span>
          </div>
          <button
            type="button"
            onClick={onRefreshTrack}
            disabled={isDetecting}
            aria-label="Refresh track detection"
            className="rounded p-1 text-[#92939B] hover:bg-[#202126] hover:text-[#F4F4F5] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isDetecting ? 'animate-spin' : ''}`} />
          </button>
        </div>
        <p className="mb-2 text-[11px] text-[#92939B]">{resolution.reason}</p>
        <div className="space-y-1.5">
          {resolution.candidates.map((candidate) => (
            <button
              key={candidate.tabId}
              type="button"
              onClick={() => onSelectSourceTab(candidate.tabId)}
              className="flex w-full items-center justify-between gap-2 rounded-md border border-[#2A2B31] bg-[#202126] px-2.5 py-2 text-left transition-colors hover:border-[#A995FF]/60"
            >
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-[#F4F4F5]">
                  {candidate.track?.title}
                </p>
                <p className="truncate text-[11px] text-[#92939B]">
                  {candidate.track?.artist}
                </p>
              </div>
              <span className="shrink-0 rounded bg-[#17181B] px-1.5 py-0.5 text-[10px] font-medium text-[#92939B]">
                {candidate.track?.isPlaying ? 'Playing' : 'Paused'}
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (resolution.kind === 'unavailable') {
    const isDiagnostic =
      resolution.reason === 'missing_video_id' ||
      resolution.reason === 'missing_metadata' ||
      resolution.reason === 'unreachable';

    return (
      <section className="border-b border-[#2A2B31] bg-[#17181B] px-3.5 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#2A2B31] bg-[#202126] text-[#686A73]">
              <Disc3 className="h-5 w-5" />
            </div>
            <div className="min-w-0 pt-0.5">
              {isDiagnostic ? (
                <>
                  <p className="text-[12px] font-medium text-[#F08080]">
                    Track unavailable
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#92939B]">
                    {resolution.message}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[12px] font-medium text-[#F4F4F5]">
                    No track detected.
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#92939B]">
                    Open YouTube Music and start playing something.
                  </p>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshTrack}
            disabled={isDetecting}
            title="Refresh track detection"
            aria-label="Refresh track detection"
            className="shrink-0 rounded-md p-1.5 text-[#92939B] transition-colors hover:bg-[#202126] hover:text-[#F4F4F5] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isDetecting ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>
    );
  }

  const { selected, candidates } = resolution;
  const track = selected.track!;

  return (
    <section className="border-b border-[#2A2B31] bg-[#17181B] px-3.5 py-3">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-[#2A2B31] bg-[#202126]">
          {track.thumbnailUrl ? (
            <img
              src={track.thumbnailUrl}
              alt={`${track.title} artwork`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#686A73]">
              <Disc3 className="h-5 w-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p
              className="truncate text-[13px] font-semibold leading-tight text-[#F4F4F5]"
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
              className="shrink-0 rounded p-1 text-[#686A73] transition-colors hover:bg-[#202126] hover:text-[#F4F4F5] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${isDetecting ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <p
            className="mt-0.5 truncate text-[12px] text-[#92939B]"
            title={track.artist}
          >
            {track.artist}
          </p>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#686A73]">
                YouTube Music
              </span>
              <span className="text-[#2A2B31]">•</span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                  track.isPlaying ? 'text-[#65D69A]' : 'text-[#92939B]'
                }`}
              >
                {track.isPlaying ? (
                  <>
                    <Play className="h-2.5 w-2.5 fill-current" />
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
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[#A995FF] hover:bg-[#202126]"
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
        <div className="mt-2.5 space-y-1 border-t border-[#2A2B31] pt-2">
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
                className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-[11px] transition-colors ${
                  isActive
                    ? 'bg-[#202126] text-[#F4F4F5]'
                    : 'text-[#92939B] hover:bg-[#202126]/60 hover:text-[#F4F4F5]'
                }`}
              >
                <span className="truncate pr-2">
                  {cand.track?.title} — {cand.track?.artist}
                </span>
                <span className="shrink-0 text-[10px] text-[#686A73]">
                  {isActive ? 'Selected' : cand.track?.isPlaying ? 'Playing' : 'Paused'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
