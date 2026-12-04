import type { TrackExtractionResult } from '../track-detection/parser';

export type ExtensionMessage =
  | { type: 'GET_CURRENT_TRACK' }
  | { type: 'TRACK_UPDATED'; payload: TrackExtractionResult };

export type GetCurrentTrackResponse =
  | ({ ok: true } & TrackExtractionResult)
  | { ok: false; error: string };
