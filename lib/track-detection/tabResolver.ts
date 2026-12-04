import type { TabTrackSnapshot, TrackResolutionState } from '../types';

export function resolveTrackFromTabs(
  snapshots: TabTrackSnapshot[],
  preferredTabId?: number | null,
): TrackResolutionState {
  if (snapshots.length === 0) {
    return {
      kind: 'unavailable',
      reason: 'no_ytmusic_tab',
      message: 'No track detected. Open YouTube Music and start playing something.',
      tabs: [],
    };
  }

  const detected = snapshots.filter(
    (snap) => snap.status === 'detected' && snap.track !== null,
  );

  if (detected.length === 0) {
    const missingIdTab = snapshots.find((s) => s.status === 'missing_video_id');
    if (missingIdTab) {
      return {
        kind: 'unavailable',
        reason: 'missing_video_id',
        message:
          missingIdTab.reason ??
          'Track detected on YouTube Music, but its YouTube video ID could not be verified.',
        tabs: snapshots,
      };
    }

    const missingMetaTab = snapshots.find((s) => s.status === 'missing_metadata');
    if (missingMetaTab) {
      return {
        kind: 'unavailable',
        reason: 'missing_metadata',
        message:
          missingMetaTab.reason ??
          'YouTube Music is still loading track metadata.',
        tabs: snapshots,
      };
    }

    const unreachableTab = snapshots.find((s) => s.reason === 'unreachable');
    if (unreachableTab) {
      return {
        kind: 'unavailable',
        reason: 'unreachable',
        message:
          'Reload your YouTube Music tab so TrackDrop can read the player.',
        tabs: snapshots,
      };
    }

    return {
      kind: 'unavailable',
      reason: 'no_track',
      message: 'No track detected. Open YouTube Music and start playing something.',
      tabs: snapshots,
    };
  }

  const playing = detected.filter((s) => s.track?.isPlaying || s.audible);

  if (playing.length === 1 && playing[0]) {
    return {
      kind: 'resolved',
      selected: playing[0],
      candidates: detected,
    };
  }

  if (playing.length > 1) {
    if (preferredTabId != null) {
      const preferred = playing.find((s) => s.tabId === preferredTabId);
      if (preferred) {
        return {
          kind: 'resolved',
          selected: preferred,
          candidates: detected,
        };
      }
    }

    const focusedPlaying = playing.filter(
      (s) => s.windowFocused && s.activeInWindow,
    );
    if (focusedPlaying.length === 1 && focusedPlaying[0]) {
      return {
        kind: 'resolved',
        selected: focusedPlaying[0],
        candidates: detected,
      };
    }

    return {
      kind: 'ambiguous',
      candidates: playing,
      reason: 'Multiple YouTube Music tabs are playing. Select which track to save.',
    };
  }

  // Zero tabs are actively playing (all detected tabs are paused)
  if (detected.length === 1 && detected[0]) {
    return {
      kind: 'resolved',
      selected: detected[0],
      candidates: detected,
    };
  }

  if (preferredTabId != null) {
    const preferred = detected.find((s) => s.tabId === preferredTabId);
    if (preferred) {
      return {
        kind: 'resolved',
        selected: preferred,
        candidates: detected,
      };
    }
  }

  const focusedDetected = detected.filter(
    (s) => s.windowFocused && s.activeInWindow,
  );
  if (focusedDetected.length === 1 && focusedDetected[0]) {
    return {
      kind: 'resolved',
      selected: focusedDetected[0],
      candidates: detected,
    };
  }

  return {
    kind: 'ambiguous',
    candidates: detected,
    reason: 'Multiple YouTube Music tabs have tracks open. Select which one to save.',
  };
}
