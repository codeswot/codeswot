import { describe, expect, test } from 'bun:test';
import {
  answerBody,
  callPhaseLabel,
  isRingingForVisitor,
  ownerTrackFor,
  publishTracksBody,
  pullTracksBody,
  sameTrack,
  toCall,
  toSfuReply,
  type CallRecord,
} from './call';

const call = (overrides: Partial<CallRecord> = {}): CallRecord => ({
  id: 'call1',
  chat: 'chat1',
  status: 'ringing',
  caller: 'owner',
  ownerSession: '',
  ownerTrack: '',
  visitorSession: '',
  visitorTrack: '',
  ...overrides,
});

describe('toCall', () => {
  const stored = {
    id: 'call1',
    collectionId: 'calls',
    collectionName: 'calls',
    chat: 'chat1',
    status: 'active',
    caller: 'visitor',
    ownerSession: 's1',
    ownerTrack: 'audio',
    visitorSession: '',
    visitorTrack: '',
  };

  test('reads the stored call', () => {
    expect(toCall(stored)).toMatchObject({ status: 'active', caller: 'visitor' });
  });

  test('treats an unknown status as ended', () => {
    expect(toCall({ ...stored, status: 'weird' }).status).toBe('ended');
  });
});

describe('ringing', () => {
  test('only a ringing call from the owner rings for the visitor', () => {
    expect(isRingingForVisitor(call())).toBe(true);
    expect(isRingingForVisitor(call({ caller: 'visitor' }))).toBe(false);
    expect(isRingingForVisitor(call({ status: 'active' }))).toBe(false);
  });
});

describe('ownerTrackFor', () => {
  test('appears once the owner has published', () => {
    expect(ownerTrackFor(call({ ownerSession: 's1' }))).toBeUndefined();
    expect(ownerTrackFor(call({ ownerSession: 's1', ownerTrack: 'audio' }))).toEqual({
      sessionId: 's1',
      trackName: 'audio',
    });
  });

  test('sameTrack compares session and name', () => {
    const track = { sessionId: 's1', trackName: 'audio' };
    expect(sameTrack(track, { ...track })).toBe(true);
    expect(sameTrack(track, { ...track, sessionId: 's2' })).toBe(false);
    expect(sameTrack(undefined, track)).toBe(false);
  });
});

describe('Cloudflare SFU bodies', () => {
  test('publish, pull and answer match the SFU format', () => {
    expect(publishTracksBody('v=0', '0')).toEqual({
      sessionDescription: { type: 'offer', sdp: 'v=0' },
      tracks: [{ location: 'local', mid: '0', trackName: 'audio' }],
    });
    expect(pullTracksBody({ sessionId: 's1', trackName: 'audio' })).toEqual({
      tracks: [{ location: 'remote', sessionId: 's1', trackName: 'audio' }],
    });
    expect(answerBody('v=1')).toEqual({ sessionDescription: { type: 'answer', sdp: 'v=1' } });
  });

  test('toSfuReply reads the description and renegotiation flag', () => {
    expect(
      toSfuReply({
        requiresImmediateRenegotiation: true,
        sessionDescription: { type: 'offer', sdp: 'v=0' },
      }),
    ).toEqual({ type: 'offer', sdp: 'v=0', requiresRenegotiation: true });
  });

  test('toSfuReply tolerates missing or malformed fields', () => {
    expect(toSfuReply(null)).toEqual({ type: '', sdp: '', requiresRenegotiation: false });
    expect(toSfuReply({ sessionDescription: { type: 'bogus', sdp: 1 } })).toEqual({
      type: '',
      sdp: '',
      requiresRenegotiation: false,
    });
  });
});

test('callPhaseLabel describes each phase', () => {
  expect(callPhaseLabel('waiting')).toBe('Calling…');
  expect(callPhaseLabel('idle')).toBe('');
});
