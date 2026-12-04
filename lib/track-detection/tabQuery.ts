import type { GetCurrentTrackResponse } from '../messaging/protocol';
import type { TabTrackSnapshot, TrackResolutionState } from '../types';
import { resolveTrackFromTabs } from './tabResolver';

const TAB_MESSAGE_TIMEOUT_MS = 1200;

function sendGetCurrentTrack(tabId: number): Promise<GetCurrentTrackResponse> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve({ ok: false, error: 'timeout' });
    }, TAB_MESSAGE_TIMEOUT_MS);

    chrome.tabs.sendMessage(
      tabId,
      { type: 'GET_CURRENT_TRACK' },
      (response?: GetCurrentTrackResponse) => {
        clearTimeout(timer);
        if (chrome.runtime.lastError || !response) {
          resolve({
            ok: false,
            error: chrome.runtime.lastError?.message ?? 'unreachable',
          });
          return;
        }
        resolve(response);
      },
    );
  });
}

export async function querySingleYouTubeMusicTab(
  tabId: number,
): Promise<TabTrackSnapshot | null> {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab.id || !tab.url?.startsWith('https://music.youtube.com')) {
      return null;
    }

    const win = tab.windowId ? await chrome.windows.get(tab.windowId).catch(() => null) : null;
    const response = await sendGetCurrentTrack(tab.id);

    if (!response.ok) {
      return {
        tabId: tab.id,
        windowId: tab.windowId ?? -1,
        tabTitle: tab.title ?? 'YouTube Music',
        tabUrl: tab.url ?? '',
        activeInWindow: Boolean(tab.active),
        windowFocused: Boolean(win?.focused),
        audible: Boolean(tab.audible),
        status: 'no_track',
        track: null,
        reason: 'unreachable',
      };
    }

    return {
      tabId: tab.id,
      windowId: tab.windowId ?? -1,
      tabTitle: tab.title ?? 'YouTube Music',
      tabUrl: tab.url ?? '',
      activeInWindow: Boolean(tab.active),
      windowFocused: Boolean(win?.focused),
      audible: Boolean(tab.audible),
      status: response.status,
      track: response.track,
      reason: response.reason,
    };
  } catch {
    return null;
  }
}

export async function queryAllYouTubeMusicTabs(
  preferredTabId?: number | null,
): Promise<TrackResolutionState> {
  const [tabs, windows] = await Promise.all([
    chrome.tabs.query({ url: 'https://music.youtube.com/*' }),
    chrome.windows.getAll(),
  ]);

  const focusedWindowIds = new Set(
    windows.filter((w) => w.focused && w.id !== undefined).map((w) => w.id!),
  );

  const snapshots: TabTrackSnapshot[] = await Promise.all(
    tabs
      .filter((tab): tab is chrome.tabs.Tab & { id: number } => typeof tab.id === 'number')
      .map(async (tab) => {
        const response = await sendGetCurrentTrack(tab.id);
        const windowFocused =
          tab.windowId !== undefined && focusedWindowIds.has(tab.windowId);

        if (!response.ok) {
          return {
            tabId: tab.id,
            windowId: tab.windowId ?? -1,
            tabTitle: tab.title ?? 'YouTube Music',
            tabUrl: tab.url ?? '',
            activeInWindow: Boolean(tab.active),
            windowFocused,
            audible: Boolean(tab.audible),
            status: 'no_track',
            track: null,
            reason: 'unreachable',
          } satisfies TabTrackSnapshot;
        }

        return {
          tabId: tab.id,
          windowId: tab.windowId ?? -1,
          tabTitle: tab.title ?? 'YouTube Music',
          tabUrl: tab.url ?? '',
          activeInWindow: Boolean(tab.active),
          windowFocused,
          audible: Boolean(tab.audible),
          status: response.status,
          track: response.track,
          reason: response.reason,
        } satisfies TabTrackSnapshot;
      }),
  );

  return resolveTrackFromTabs(snapshots, preferredTabId);
}
