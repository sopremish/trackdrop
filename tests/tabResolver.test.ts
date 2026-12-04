import { describe, expect, it } from 'vitest';
import { resolveTrackFromTabs } from '../lib/track-detection/tabResolver';
import type { DetectedTrack, TabTrackSnapshot } from '../lib/types';

function makeTrack(
  videoId: string,
  title: string,
  isPlaying: boolean,
): DetectedTrack {
  return {
    videoId,
    title,
    artist: 'Test Artist',
    isPlaying,
    source: 'youtube-music',
    detectedAt: 1700000000000,
  };
}

function makeTab(
  overrides: Partial<TabTrackSnapshot> & { tabId: number },
): TabTrackSnapshot {
  return {
    windowId: 1,
    tabTitle: 'YouTube Music',
    tabUrl: 'https://music.youtube.com/',
    activeInWindow: false,
    windowFocused: false,
    audible: false,
    status: 'no_track',
    track: null,
    ...overrides,
  };
}

describe('resolveTrackFromTabs', () => {
  it('handles missing YouTube Music tabs', () => {
    const result = resolveTrackFromTabs([]);
    expect(result.kind).toBe('unavailable');
    if (result.kind === 'unavailable') {
      expect(result.reason).toBe('no_ytmusic_tab');
    }
  });

  it('selects the single actively playing tab even when in background', () => {
    const pausedFocused = makeTab({
      tabId: 1,
      activeInWindow: true,
      windowFocused: true,
      status: 'detected',
      track: makeTrack('aaaaaaaaaaa', 'Paused Song', false),
    });
    const playingBackground = makeTab({
      tabId: 2,
      activeInWindow: false,
      windowFocused: false,
      audible: true,
      status: 'detected',
      track: makeTrack('bbbbbbbbbbb', 'Playing Song', true),
    });

    const result = resolveTrackFromTabs([pausedFocused, playingBackground]);
    expect(result.kind).toBe('resolved');
    if (result.kind === 'resolved') {
      expect(result.selected.tabId).toBe(2);
      expect(result.selected.track?.videoId).toBe('bbbbbbbbbbb');
    }
  });

  it('prefers the currently focused active playing tab when multiple tabs play', () => {
    const bgPlaying = makeTab({
      tabId: 10,
      activeInWindow: false,
      windowFocused: false,
      audible: true,
      status: 'detected',
      track: makeTrack('aaaaaaaaaaa', 'Background Track', true),
    });
    const fgPlaying = makeTab({
      tabId: 20,
      activeInWindow: true,
      windowFocused: true,
      audible: true,
      status: 'detected',
      track: makeTrack('bbbbbbbbbbb', 'Foreground Track', true),
    });

    const result = resolveTrackFromTabs([bgPlaying, fgPlaying]);
    expect(result.kind).toBe('resolved');
    if (result.kind === 'resolved') {
      expect(result.selected.tabId).toBe(20);
    }
  });

  it('returns ambiguous state when multiple background tabs play and cannot be distinguished', () => {
    const tabA = makeTab({
      tabId: 10,
      activeInWindow: false,
      windowFocused: false,
      audible: true,
      status: 'detected',
      track: makeTrack('aaaaaaaaaaa', 'Track A', true),
    });
    const tabB = makeTab({
      tabId: 20,
      activeInWindow: false,
      windowFocused: false,
      audible: true,
      status: 'detected',
      track: makeTrack('bbbbbbbbbbb', 'Track B', true),
    });

    const result = resolveTrackFromTabs([tabA, tabB]);
    expect(result.kind).toBe('ambiguous');
    if (result.kind === 'ambiguous') {
      expect(result.candidates).toHaveLength(2);
    }
  });

  it('resolves ambiguity when user has selected a preferred tab ID', () => {
    const tabA = makeTab({
      tabId: 10,
      status: 'detected',
      track: makeTrack('aaaaaaaaaaa', 'Track A', true),
    });
    const tabB = makeTab({
      tabId: 20,
      status: 'detected',
      track: makeTrack('bbbbbbbbbbb', 'Track B', true),
    });

    const result = resolveTrackFromTabs([tabA, tabB], 20);
    expect(result.kind).toBe('resolved');
    if (result.kind === 'resolved') {
      expect(result.selected.tabId).toBe(20);
    }
  });

  it('surfaces missing_video_id diagnostic when tab has title but no verified video ID', () => {
    const missingIdTab = makeTab({
      tabId: 5,
      status: 'missing_video_id',
      reason: 'Could not verify video ID',
    });

    const result = resolveTrackFromTabs([missingIdTab]);
    expect(result.kind).toBe('unavailable');
    if (result.kind === 'unavailable') {
      expect(result.reason).toBe('missing_video_id');
    }
  });
});
