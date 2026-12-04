import { describe, expect, it } from 'vitest';
import {
  areTracksEquivalent,
  extractTrackFromDom,
} from '../lib/track-detection/parser';

function createYtMusicDoc(html: string): Document {
  const doc = document.implementation.createHTMLDocument('YouTube Music');
  doc.body.innerHTML = html;
  return doc;
}

describe('extractTrackFromDom', () => {
  it('parses track metadata, artist from byline, artwork, and URL video ID', () => {
    const doc = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">Midnight City</div>
        <div class="byline">M83 • Hurry Up, We're Dreaming • 2011</div>
        <img class="image" src="https://lh3.googleusercontent.com/artwork-123" />
        <button id="play-pause-button" aria-label="Pause"></button>
      </ytmusic-player-bar>
    `);

    const result = extractTrackFromDom(
      doc,
      'https://music.youtube.com/watch?v=dX3k_QDnzHE&list=RDAMVMdX3k_QDnzHE',
      undefined,
      1700000000000,
    );

    expect(result.status).toBe('detected');
    expect(result.track).toEqual({
      videoId: 'dX3k_QDnzHE',
      title: 'Midnight City',
      artist: 'M83',
      thumbnailUrl: 'https://lh3.googleusercontent.com/artwork-123',
      isPlaying: true,
      source: 'youtube-music',
      detectedAt: 1700000000000,
    });
  });

  it('detects paused state from play/pause button and video element', () => {
    const doc = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">Digital Love</div>
        <div class="byline">Daft Punk • Discovery</div>
        <button id="play-pause-button" aria-label="Play"></button>
      </ytmusic-player-bar>
      <video src="blob:https://music.youtube.com/123"></video>
    `);

    const video = doc.querySelector('video')!;
    Object.defineProperty(video, 'paused', { value: true });
    Object.defineProperty(video, 'ended', { value: false });
    Object.defineProperty(video, 'readyState', { value: 4 });

    const result = extractTrackFromDom(
      doc,
      'https://music.youtube.com/watch?v=QOngRDVtEQI',
    );

    expect(result.status).toBe('detected');
    expect(result.track?.isPlaying).toBe(false);
  });

  it('falls back to #movie_player link or MAIN-world hint when URL has no v param', () => {
    const docWithLink = createYtMusicDoc(`
      <div id="movie_player">
        <a class="ytp-title-link" href="https://www.youtube.com/watch?v=9bZkp7q19f0">Link</a>
      </div>
      <ytmusic-player-bar>
        <div class="title">Track on Home</div>
        <div class="byline">Artist Name</div>
        <button id="play-pause-button" aria-label="Pause"></button>
      </ytmusic-player-bar>
    `);

    const fromLink = extractTrackFromDom(
      docWithLink,
      'https://music.youtube.com/',
    );
    expect(fromLink.status).toBe('detected');
    expect(fromLink.track?.videoId).toBe('9bZkp7q19f0');

    const docWithHintOnly = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">Album Track</div>
        <div class="byline">Artist B • Album X • 2024</div>
        <img class="image" src="https://lh3.googleusercontent.com/album-art" />
        <button id="play-pause-button" aria-label="Pause"></button>
      </ytmusic-player-bar>
    `);

    const fromHint = extractTrackFromDom(
      docWithHintOnly,
      'https://music.youtube.com/playlist?list=PL12345',
      { videoId: 'kJQP7kiw5Fk' },
    );
    expect(fromHint.status).toBe('detected');
    expect(fromHint.track?.videoId).toBe('kJQP7kiw5Fk');
  });

  it('returns missing_video_id and never guesses when video ID is unavailable', () => {
    const doc = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">Unknown Source Track</div>
        <div class="byline">Some Artist • Some Album</div>
        <img class="image" src="https://lh3.googleusercontent.com/no-id-here" />
      </ytmusic-player-bar>
    `);

    const result = extractTrackFromDom(doc, 'https://music.youtube.com/explore');

    expect(result.status).toBe('missing_video_id');
    expect(result.track).toBeNull();
  });

  it('returns missing_metadata when title is missing even if video ID exists', () => {
    const doc = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">   </div>
        <div class="byline">Artist</div>
      </ytmusic-player-bar>
    `);

    const result = extractTrackFromDom(
      doc,
      'https://music.youtube.com/watch?v=dX3k_QDnzHE',
    );

    expect(result.status).toBe('missing_metadata');
    expect(result.track).toBeNull();
  });

  it('returns no_track when player bar is absent or empty', () => {
    const doc = createYtMusicDoc(`<ytmusic-app></ytmusic-app>`);
    const result = extractTrackFromDom(doc, 'https://music.youtube.com/');

    expect(result.status).toBe('no_track');
    expect(result.track).toBeNull();
  });

  it('detects track changes and ignores identical snapshots', () => {
    const docA = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">Song A</div>
        <div class="byline">Artist A</div>
        <button id="play-pause-button" aria-label="Pause"></button>
      </ytmusic-player-bar>
    `);
    const docB = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">Song B</div>
        <div class="byline">Artist B</div>
        <button id="play-pause-button" aria-label="Pause"></button>
      </ytmusic-player-bar>
    `);

    const first = extractTrackFromDom(
      docA,
      'https://music.youtube.com/watch?v=aaaaaaaaaaa',
      undefined,
      100,
    );
    const sameAgain = extractTrackFromDom(
      docA,
      'https://music.youtube.com/watch?v=aaaaaaaaaaa',
      undefined,
      200,
    );
    const nextTrack = extractTrackFromDom(
      docB,
      'https://music.youtube.com/watch?v=bbbbbbbbbbb',
      undefined,
      300,
    );

    expect(areTracksEquivalent(first, sameAgain)).toBe(true);
    expect(areTracksEquivalent(first, nextTrack)).toBe(false);
  });

  it('rejects non-HTTPS thumbnail URLs to prevent mixed content or unsafe schemes', () => {
    const doc = createYtMusicDoc(`
      <ytmusic-player-bar>
        <div class="title">Safe Track</div>
        <div class="byline">Artist</div>
        <img class="image" src="http://example.com/insecure.jpg" />
      </ytmusic-player-bar>
    `);

    const result = extractTrackFromDom(
      doc,
      'https://music.youtube.com/watch?v=dX3k_QDnzHE',
    );
    expect(result.status).toBe('detected');
    expect(result.track?.thumbnailUrl).toBeUndefined();
  });
});
