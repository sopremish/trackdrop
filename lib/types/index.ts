export type TrackDetectionStatus =
  | 'detected'
  | 'missing_video_id'
  | 'missing_metadata'
  | 'no_track';

export interface DetectedTrack {
  videoId: string;
  title: string;
  artist: string;
  thumbnailUrl?: string;
  isPlaying: boolean;
  source: 'youtube-music';
  detectedAt: number;
}

export interface TabTrackSnapshot {
  tabId: number;
  windowId: number;
  tabTitle: string;
  tabUrl: string;
  activeInWindow: boolean;
  windowFocused: boolean;
  audible: boolean;
  status: TrackDetectionStatus;
  track: DetectedTrack | null;
  reason?: string;
}

export type TrackResolutionState =
  | {
      kind: 'resolved';
      selected: TabTrackSnapshot;
      candidates: TabTrackSnapshot[];
    }
  | {
      kind: 'ambiguous';
      candidates: TabTrackSnapshot[];
      reason: string;
    }
  | {
      kind: 'unavailable';
      reason: 'no_ytmusic_tab' | 'no_track' | 'missing_video_id' | 'missing_metadata' | 'unreachable';
      message: string;
      tabs: TabTrackSnapshot[];
    };

export interface YouTubePlaylist {
  id: string;
  title: string;
  thumbnailUrl?: string;
  itemCount: number;
}

export type AuthErrorCode =
  | 'not_configured'
  | 'web_client_needed'
  | 'permission_denied'
  | 'permission_revoked'
  | 'token_expired'
  | 'invalid_client'
  | 'network_error'
  | 'unknown';

export interface AuthError {
  code: AuthErrorCode;
  message: string;
}

export interface AuthStatus {
  isConfigured: boolean;
  isConnected: boolean;
  clientId?: string;
  redirectUrl?: string;
  error: AuthError | null;
}

export type YouTubeApiErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'quota_exceeded'
  | 'not_found'
  | 'invalid_video'
  | 'duplicate'
  | 'network_error'
  | 'unknown';

export type AddToPlaylistOutcome =
  | {
      status: 'added';
      playlistId: string;
      playlistTitle: string;
      videoId: string;
    }
  | {
      status: 'already_exists';
      playlistId: string;
      playlistTitle: string;
      videoId: string;
    }
  | {
      status: 'error';
      playlistId: string;
      playlistTitle: string;
      code: YouTubeApiErrorCode;
      message: string;
      retryable: boolean;
    };
