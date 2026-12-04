import type {
  ExtensionMessage,
  GetCurrentTrackResponse,
} from '../lib/messaging/protocol';
import {
  areTracksEquivalent,
  extractTrackFromDom,
  type TrackExtractionResult,
} from '../lib/track-detection/parser';

const DEBOUNCE_MS = 150;

function readPlayerVideoIdHint(): string | null {
  document.dispatchEvent(new Event('trackdrop:sync-player-id'));
  const value = document.documentElement.dataset.trackdropVideoId;
  return value && value.length > 0 ? value : null;
}

function captureSnapshot(): TrackExtractionResult {
  const hintVideoId = readPlayerVideoIdHint();
  return extractTrackFromDom(document, window.location.href, {
    videoId: hintVideoId,
  });
}

export default defineContentScript({
  matches: ['https://music.youtube.com/*'],
  runAt: 'document_idle',
  main(ctx) {
    let lastSnapshot: TrackExtractionResult | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let playerBarObserver: MutationObserver | null = null;
    let bootstrapObserver: MutationObserver | null = null;
    let boundVideoEl: HTMLVideoElement | null = null;

    const emitIfChanged = () => {
      const snapshot = captureSnapshot();
      if (areTracksEquivalent(lastSnapshot, snapshot)) {
        return;
      }
      lastSnapshot = snapshot;

      const message: ExtensionMessage = {
        type: 'TRACK_UPDATED',
        payload: snapshot,
      };
      chrome.runtime.sendMessage(message).catch(() => {
        // Popup or background listener may not be active; ignore cleanly.
      });
    };

    const scheduleCheck = () => {
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer);
      }
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        attachObserversIfNeeded();
        emitIfChanged();
      }, DEBOUNCE_MS);
    };

    const onVideoEvent = () => {
      scheduleCheck();
    };

    const bindVideoElement = () => {
      const video = document.querySelector('video');
      if (video === boundVideoEl) return;

      if (boundVideoEl) {
        boundVideoEl.removeEventListener('play', onVideoEvent);
        boundVideoEl.removeEventListener('pause', onVideoEvent);
        boundVideoEl.removeEventListener('ended', onVideoEvent);
        boundVideoEl.removeEventListener('loadedmetadata', onVideoEvent);
        boundVideoEl.removeEventListener('emptied', onVideoEvent);
      }

      boundVideoEl = video;
      if (boundVideoEl) {
        boundVideoEl.addEventListener('play', onVideoEvent);
        boundVideoEl.addEventListener('pause', onVideoEvent);
        boundVideoEl.addEventListener('ended', onVideoEvent);
        boundVideoEl.addEventListener('loadedmetadata', onVideoEvent);
        boundVideoEl.addEventListener('emptied', onVideoEvent);
      }
    };

    const attachObserversIfNeeded = () => {
      bindVideoElement();

      const playerBar = document.querySelector('ytmusic-player-bar');
      if (playerBar && !playerBarObserver) {
        playerBarObserver = new MutationObserver(() => {
          scheduleCheck();
        });
        playerBarObserver.observe(playerBar, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['aria-label', 'title', 'src', 'playing', 'video-id'],
        });

        if (bootstrapObserver) {
          bootstrapObserver.disconnect();
          bootstrapObserver = null;
        }
      } else if (!playerBar && !bootstrapObserver) {
        const root = document.querySelector('ytmusic-app') ?? document.body;
        if (root) {
          bootstrapObserver = new MutationObserver(() => {
            if (document.querySelector('ytmusic-player-bar')) {
              attachObserversIfNeeded();
              scheduleCheck();
            }
          });
          bootstrapObserver.observe(root, {
            childList: true,
            subtree: false,
          });
        }
      }
    };

    const onNavigate = () => {
      scheduleCheck();
    };

    const onMessage = (
      message: ExtensionMessage,
      _sender: chrome.runtime.MessageSender,
      sendResponse: (response: GetCurrentTrackResponse) => void,
    ) => {
      if (message?.type === 'GET_CURRENT_TRACK') {
        attachObserversIfNeeded();
        const snapshot = captureSnapshot();
        lastSnapshot = snapshot;
        sendResponse({ ok: true, ...snapshot });
        return false;
      }
      return false;
    };

    window.addEventListener('yt-navigate-finish', onNavigate);
    window.addEventListener('popstate', onNavigate);
    window.addEventListener('hashchange', onNavigate);
    chrome.runtime.onMessage.addListener(onMessage);

    attachObserversIfNeeded();
    emitIfChanged();

    ctx.onInvalidated(() => {
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer);
      }
      playerBarObserver?.disconnect();
      bootstrapObserver?.disconnect();
      if (boundVideoEl) {
        boundVideoEl.removeEventListener('play', onVideoEvent);
        boundVideoEl.removeEventListener('pause', onVideoEvent);
        boundVideoEl.removeEventListener('ended', onVideoEvent);
        boundVideoEl.removeEventListener('loadedmetadata', onVideoEvent);
        boundVideoEl.removeEventListener('emptied', onVideoEvent);
      }
      window.removeEventListener('yt-navigate-finish', onNavigate);
      window.removeEventListener('popstate', onNavigate);
      window.removeEventListener('hashchange', onNavigate);
      chrome.runtime.onMessage.removeListener(onMessage);
    });
  },
});
