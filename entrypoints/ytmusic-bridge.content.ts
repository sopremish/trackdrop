const VALID_ID_RE = /^[A-Za-z0-9_-]{11}$/;

interface PlayerWithVideoData {
  getVideoData?: () => { video_id?: string; title?: string } | undefined;
}

function readCurrentPlayerVideoId(): string | null {
  const moviePlayer = document.querySelector('#movie_player') as
    | (Element & PlayerWithVideoData)
    | null;
  const fromMoviePlayer = moviePlayer?.getVideoData?.()?.video_id;
  if (typeof fromMoviePlayer === 'string' && VALID_ID_RE.test(fromMoviePlayer)) {
    return fromMoviePlayer;
  }

  const ytMusicPlayer = document.querySelector('ytmusic-player') as
    | (Element & { playerApi?: PlayerWithVideoData; getPlayer?: () => PlayerWithVideoData })
    | null;
  const api = ytMusicPlayer?.getPlayer?.() ?? ytMusicPlayer?.playerApi;
  const fromYtMusicPlayer = api?.getVideoData?.()?.video_id;
  if (typeof fromYtMusicPlayer === 'string' && VALID_ID_RE.test(fromYtMusicPlayer)) {
    return fromYtMusicPlayer;
  }

  return null;
}

export default defineContentScript({
  matches: ['https://music.youtube.com/*'],
  world: 'MAIN',
  runAt: 'document_idle',
  main() {
    const bridgeWindow = window as Window & {
      __trackdropBridgeCleanup?: () => void;
    };
    bridgeWindow.__trackdropBridgeCleanup?.();

    const onSyncRequest = () => {
      const videoId = readCurrentPlayerVideoId();
      if (videoId) {
        document.documentElement.dataset.trackdropVideoId = videoId;
      } else {
        delete document.documentElement.dataset.trackdropVideoId;
      }
    };

    document.addEventListener('trackdrop:sync-player-id', onSyncRequest);
    bridgeWindow.__trackdropBridgeCleanup = () => {
      document.removeEventListener('trackdrop:sync-player-id', onSyncRequest);
      delete document.documentElement.dataset.trackdropVideoId;
    };
  },
});
