import type { StoredRecord } from './records';

export const AUDIO_TRACK_NAME = 'audio';

export type CallStatus = 'ringing' | 'active' | 'ended';
export type CallSide = 'owner' | 'visitor';
export type CallPhase = 'idle' | 'connecting' | 'waiting' | 'connected' | 'failed';

export interface CallRecord {
  id: string;
  chat: string;
  status: CallStatus;
  caller: CallSide;
  ownerSession: string;
  ownerTrack: string;
  visitorSession: string;
  visitorTrack: string;
}

export interface StoredCall extends StoredRecord {
  chat: string;
  status: string;
  caller: string;
  ownerSession: string;
  ownerTrack: string;
  visitorSession: string;
  visitorTrack: string;
}

export interface RemoteTrack {
  sessionId: string;
  trackName: string;
}

export interface SfuReply {
  type: RTCSdpType | '';
  sdp: string;
  requiresRenegotiation: boolean;
}

const STATUSES: readonly CallStatus[] = ['ringing', 'active', 'ended'];

export const toCall = (stored: StoredCall): CallRecord => ({
  id: stored.id,
  chat: stored.chat,
  status: STATUSES.find((status) => status === stored.status) ?? 'ended',
  caller: stored.caller === 'owner' ? 'owner' : 'visitor',
  ownerSession: stored.ownerSession,
  ownerTrack: stored.ownerTrack,
  visitorSession: stored.visitorSession,
  visitorTrack: stored.visitorTrack,
});

export const isRingingForVisitor = (call: CallRecord) =>
  call.status === 'ringing' && call.caller === 'owner';

export const ownerTrackFor = (call: CallRecord): RemoteTrack | undefined =>
  call.ownerSession && call.ownerTrack
    ? { sessionId: call.ownerSession, trackName: call.ownerTrack }
    : undefined;

export const sameTrack = (first: RemoteTrack | undefined, second: RemoteTrack | undefined) =>
  first?.sessionId === second?.sessionId && first?.trackName === second?.trackName;

export const publishTracksBody = (sdp: string, mid: string) => ({
  sessionDescription: { type: 'offer', sdp },
  tracks: [{ location: 'local', mid, trackName: AUDIO_TRACK_NAME }],
});

export const pullTracksBody = (track: RemoteTrack) => ({
  tracks: [{ location: 'remote', sessionId: track.sessionId, trackName: track.trackName }],
});

export const answerBody = (sdp: string) => ({ sessionDescription: { type: 'answer', sdp } });

const SDP_TYPES: readonly RTCSdpType[] = ['offer', 'answer', 'pranswer', 'rollback'];

export const toSfuReply = (response: unknown): SfuReply => {
  const body = typeof response === 'object' && response !== null ? response : {};
  const description =
    'sessionDescription' in body &&
    typeof body.sessionDescription === 'object' &&
    body.sessionDescription !== null
      ? body.sessionDescription
      : {};
  const type =
    'type' in description ? SDP_TYPES.find((known) => known === description.type) : undefined;
  const sdp = 'sdp' in description && typeof description.sdp === 'string' ? description.sdp : '';
  return {
    type: type ?? '',
    sdp,
    requiresRenegotiation:
      'requiresImmediateRenegotiation' in body && body.requiresImmediateRenegotiation === true,
  };
};

export const callPhaseLabel = (phase: CallPhase) =>
  ({
    idle: '',
    connecting: 'Connecting…',
    waiting: 'Calling…',
    connected: 'In call',
    failed: 'The call could not connect.',
  })[phase];
