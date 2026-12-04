import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GoogleAuthError, googleAuthService } from '../../lib/auth/googleAuth';
import type { ExtensionMessage } from '../../lib/messaging/protocol';
import { extensionStorage } from '../../lib/storage/extensionStorage';
import {
  queryAllYouTubeMusicTabs,
  querySingleYouTubeMusicTab,
} from '../../lib/track-detection/tabQuery';
import type {
  AuthStatus,
  TrackResolutionState,
  YouTubePlaylist,
} from '../../lib/types';
import { YouTubeApiError, youtubeApiService } from '../../lib/youtube/youtubeApi';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { NowPlayingCard } from './components/NowPlayingCard';
import {
  PlaylistSection,
  type FeedbackBannerState,
} from './components/PlaylistSection';
import { SettingsPanel } from './components/SettingsPanel';
import { WelcomeAuthCard } from './components/WelcomeAuthCard';

const INITIAL_AUTH_STATUS: AuthStatus = {
  isConfigured: true,
  isConnected: false,
  error: null,
};

const INITIAL_TRACK_RESOLUTION: TrackResolutionState = {
  kind: 'unavailable',
  reason: 'no_track',
  message: 'Open YouTube Music and play something you love.',
  tabs: [],
};

function getExtensionVersion(): string {
  try {
    return chrome.runtime.getManifest().version ?? '0.2.0';
  } catch {
    return '0.2.0';
  }
}

export default function App() {
  const version = useMemo(() => getExtensionVersion(), []);
  const [authStatus, setAuthStatus] = useState<AuthStatus>(INITIAL_AUTH_STATUS);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [trackResolution, setTrackResolution] = useState<TrackResolutionState>(
    INITIAL_TRACK_RESOLUTION,
  );
  const [isDetectingTrack, setIsDetectingTrack] = useState(true);
  const preferredTabIdRef = useRef<number | null>(null);

  const [playlists, setPlaylists] = useState<YouTubePlaylist[]>([]);
  const [isLoadingPlaylists, setIsLoadingPlaylists] = useState(false);
  const [playlistsError, setPlaylistsError] = useState<string | null>(null);

  const [pendingPlaylistId, setPendingPlaylistId] = useState<string | null>(null);
  const [failedPlaylistId, setFailedPlaylistId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBannerState | null>(null);
  const [savedByVideoId, setSavedByVideoId] = useState<Record<string, string[]>>({});

  const refreshTrack = useCallback(async (overridePreferredTabId?: number | null) => {
    setIsDetectingTrack(true);
    try {
      const targetPreferred =
        overridePreferredTabId !== undefined
          ? overridePreferredTabId
          : preferredTabIdRef.current;
      const resolved = await queryAllYouTubeMusicTabs(targetPreferred);
      setTrackResolution(resolved);
    } finally {
      setIsDetectingTrack(false);
    }
  }, []);

  const fetchPlaylists = useCallback(async () => {
    setIsLoadingPlaylists(true);
    setPlaylistsError(null);
    try {
      const freshPlaylists = await googleAuthService.runWithToken((token) =>
        youtubeApiService.fetchPersonalPlaylists(token),
      );
      setPlaylists(freshPlaylists);
      await extensionStorage.setPlaylistsCache(freshPlaylists);
    } catch (err) {
      if (err instanceof GoogleAuthError) {
        setAuthStatus((prev) => ({
          isConfigured: err.code !== 'not_configured',
          isConnected: false,
          redirectUrl: prev.redirectUrl,
          error: err.toAuthError(),
        }));
        setPlaylists([]);
        setPlaylistsError(err.message);
      } else if (err instanceof YouTubeApiError) {
        setPlaylistsError(err.message);
      } else {
        setPlaylistsError('Unable to load playlists from YouTube.');
      }
    } finally {
      setIsLoadingPlaylists(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const [status, cached, storedPreferredTabId] = await Promise.all([
        googleAuthService.getStatus(),
        extensionStorage.getPlaylistsCache(),
        extensionStorage.getPreferredTabId(),
      ]);

      if (cancelled) return;

      preferredTabIdRef.current = storedPreferredTabId;
      setAuthStatus(status);

      if (status.isConnected && cached) {
        setPlaylists(cached.playlists);
      }

      await refreshTrack(storedPreferredTabId);

      if (!cancelled && status.isConnected) {
        await fetchPlaylists();
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [fetchPlaylists, refreshTrack]);

  useEffect(() => {
    const onRuntimeMessage = (message: ExtensionMessage) => {
      if (message?.type === 'TRACK_UPDATED') {
        void refreshTrack();
      }
    };

    chrome.runtime.onMessage.addListener(onRuntimeMessage);
    return () => {
      chrome.runtime.onMessage.removeListener(onRuntimeMessage);
    };
  }, [refreshTrack]);

  const handleSelectSourceTab = useCallback(
    async (tabId: number) => {
      preferredTabIdRef.current = tabId;
      await extensionStorage.setPreferredTabId(tabId);
      setFeedback(null);
      setFailedPlaylistId(null);
      await refreshTrack(tabId);
    },
    [refreshTrack],
  );

  const handleConnect = useCallback(async () => {
    setIsConnecting(true);
    setFeedback(null);
    setFailedPlaylistId(null);
    try {
      const status = await googleAuthService.connect();
      setAuthStatus(status);
      setShowSettings(false);
      await fetchPlaylists();
    } catch (err) {
      if (err instanceof GoogleAuthError) {
        setAuthStatus((prev) => ({
          ...prev,
          isConfigured: err.code !== 'not_configured',
          isConnected: false,
          error: err.toAuthError(),
        }));
      } else {
        setAuthStatus((prev) => ({
          ...prev,
          isConnected: false,
          error: {
            code: 'unknown',
            message: 'Unable to connect to Google.',
          },
        }));
      }
    } finally {
      setIsConnecting(false);
    }
  }, [fetchPlaylists]);

  const handleDisconnect = useCallback(async () => {
    setIsConnecting(true);
    try {
      const status = await googleAuthService.disconnect();
      setAuthStatus(status);
      setPlaylists([]);
      setPlaylistsError(null);
      setFeedback(null);
      setFailedPlaylistId(null);
      setSavedByVideoId({});
      setShowSettings(false);
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const currentTrack =
    trackResolution.kind === 'resolved' ? trackResolution.selected.track : null;
  const currentTabId =
    trackResolution.kind === 'resolved' ? trackResolution.selected.tabId : null;

  const savedPlaylistIdsForTrack = useMemo(() => {
    if (!currentTrack) return new Set<string>();
    return new Set(savedByVideoId[currentTrack.videoId] ?? []);
  }, [currentTrack, savedByVideoId]);

  const markSavedForTrack = useCallback((videoId: string, playlistId: string) => {
    setSavedByVideoId((prev) => {
      const existing = prev[videoId] ?? [];
      if (existing.includes(playlistId)) return prev;
      return {
        ...prev,
        [videoId]: [...existing, playlistId],
      };
    });
  }, []);

  const handleSelectPlaylist = useCallback(
    async (playlist: YouTubePlaylist) => {
      if (!currentTrack || currentTabId === null || pendingPlaylistId !== null) {
        return;
      }

      setPendingPlaylistId(playlist.id);
      setFailedPlaylistId(null);
      setFeedback(null);

      try {
        // Revalidate the active tab track right before insertion so we never add a stale song
        const freshSnapshot = await querySingleYouTubeMusicTab(currentTabId);
        if (
          !freshSnapshot ||
          freshSnapshot.status !== 'detected' ||
          !freshSnapshot.track
        ) {
          await refreshTrack();
          setFailedPlaylistId(playlist.id);
          setFeedback({
            kind: 'error',
            title: 'Track no longer available',
            detail:
              freshSnapshot?.reason ??
              'Open YouTube Music and play a track to save it.',
          });
          return;
        }

        if (freshSnapshot.track.videoId !== currentTrack.videoId) {
          await refreshTrack();
          setFeedback({
            kind: 'info',
            title: `Track changed to "${freshSnapshot.track.title}"`,
            detail: 'Click the playlist again to save the new song.',
          });
          return;
        }

        const outcome = await googleAuthService.runWithToken((token) =>
          youtubeApiService.addVideoToPlaylist(
            token,
            playlist,
            freshSnapshot.track!.videoId,
          ),
        );

        if (outcome.status === 'added') {
          markSavedForTrack(outcome.videoId, playlist.id);
          setPlaylists((prev) => {
            const updated = prev.map((p) =>
              p.id === playlist.id ? { ...p, itemCount: p.itemCount + 1 } : p,
            );
            void extensionStorage.setPlaylistsCache(updated);
            return updated;
          });
          setFeedback({
            kind: 'success',
            title: `Added to ${playlist.title}!`,
            detail: `${freshSnapshot.track.title} is now in your playlist.`,
          });
        } else if (outcome.status === 'already_exists') {
          markSavedForTrack(outcome.videoId, playlist.id);
          setFeedback({
            kind: 'info',
            title: `Already in ${playlist.title}`,
            detail: `${freshSnapshot.track.title} is already saved there.`,
          });
        } else {
          setFailedPlaylistId(playlist.id);
          setFeedback({
            kind: 'error',
            title: `Couldn't add to ${playlist.title}`,
            detail: outcome.message,
            retryPlaylist: outcome.retryable ? playlist : undefined,
          });
        }
      } catch (err) {
        setFailedPlaylistId(playlist.id);
        if (err instanceof GoogleAuthError) {
          setAuthStatus((prev) => ({
            isConfigured: err.code !== 'not_configured',
            isConnected: false,
            redirectUrl: prev.redirectUrl,
            error: err.toAuthError(),
          }));
          setFeedback({
            kind: 'error',
            title: 'Google authorization needed',
            detail: err.message,
            reconnectRequired: true,
          });
        } else if (err instanceof YouTubeApiError) {
          setFeedback({
            kind: 'error',
            title: `Couldn't add to ${playlist.title}`,
            detail: err.message,
            retryPlaylist: err.retryable ? playlist : undefined,
          });
        } else {
          setFeedback({
            kind: 'error',
            title: `Couldn't add to ${playlist.title}`,
            detail: 'Unexpected error while saving track. Try again.',
            retryPlaylist: playlist,
          });
        }
      } finally {
        setPendingPlaylistId(null);
      }
    },
    [currentTabId, currentTrack, markSavedForTrack, pendingPlaylistId, refreshTrack],
  );

  return (
    <div className="flex h-[540px] min-h-[480px] w-[360px] flex-col overflow-x-hidden bg-[#171416] text-[#F2E4D3]">
      <Header
        authStatus={authStatus}
        showSettings={showSettings}
        onToggleSettings={() => setShowSettings((prev) => !prev)}
      />

      {showSettings ? (
        <SettingsPanel
          authStatus={authStatus}
          version={version}
          isBusy={isConnecting || isLoadingPlaylists}
          onRefreshPlaylists={() => {
            setShowSettings(false);
            void fetchPlaylists();
          }}
          onConnect={() => void handleConnect()}
          onDisconnect={() => void handleDisconnect()}
        />
      ) : (
        <>
          <NowPlayingCard
            resolution={trackResolution}
            isDetecting={isDetectingTrack}
            onRefreshTrack={() => void refreshTrack()}
            onSelectSourceTab={(tabId) => void handleSelectSourceTab(tabId)}
          />

          {!authStatus.isConnected ? (
            <WelcomeAuthCard
              authStatus={authStatus}
              isConnecting={isConnecting}
              onConnect={() => void handleConnect()}
            />
          ) : (
            <PlaylistSection
              playlists={playlists}
              isLoadingPlaylists={isLoadingPlaylists}
              playlistsError={playlistsError}
              canAddTrack={Boolean(currentTrack)}
              pendingPlaylistId={pendingPlaylistId}
              failedPlaylistId={failedPlaylistId}
              savedPlaylistIdsForTrack={savedPlaylistIdsForTrack}
              feedback={feedback}
              onDismissFeedback={() => setFeedback(null)}
              onRefreshPlaylists={() => void fetchPlaylists()}
              onSelectPlaylist={(playlist) => void handleSelectPlaylist(playlist)}
              onReconnect={() => void handleConnect()}
            />
          )}
        </>
      )}

      <Footer
        playlistCount={playlists.length}
        authStatus={authStatus}
        version={version}
      />
    </div>
  );
}
