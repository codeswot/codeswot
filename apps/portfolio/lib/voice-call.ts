import {
  answerBody,
  ownerTrackFor,
  publishTracksBody,
  pullTracksBody,
  sameTrack,
  type CallRecord,
  type RemoteTrack,
  type SfuReply,
} from './call';
import { callIceServers, createCallSession, findCall, renegotiateCall, sendCallTracks } from './db';

const GATHERING_TIMEOUT_MS = 2000;

export type VoiceCallEvent = 'waiting' | 'connected' | 'ended' | 'failed';

const gatheredDescription = (connection: RTCPeerConnection) =>
  new Promise<string>((resolve) => {
    const finish = () => resolve(connection.localDescription?.sdp ?? '');
    if (connection.iceGatheringState === 'complete') return finish();
    const timer = setTimeout(finish, GATHERING_TIMEOUT_MS);
    connection.addEventListener('icegatheringstatechange', () => {
      if (connection.iceGatheringState !== 'complete') return;
      clearTimeout(timer);
      finish();
    });
  });

const applyReply = async (connection: RTCPeerConnection, reply: SfuReply) => {
  if (!reply.type || !reply.sdp) throw new Error('The call server sent no session description.');
  await connection.setRemoteDescription({ type: reply.type, sdp: reply.sdp });
};

export class VoiceCall {
  private connection: RTCPeerConnection | undefined;
  private microphone: MediaStream | undefined;
  private received: RemoteTrack | undefined;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    readonly callId: string,
    private readonly speaker: HTMLAudioElement,
    private readonly onEvent: (event: VoiceCallEvent) => void,
  ) {}

  join() {
    this.enqueue(async () => {
      await this.connect();
      await this.followNow(await findCall(this.callId));
    });
  }

  follow(call: CallRecord) {
    this.enqueue(async () => this.followNow(call));
  }

  setMuted(muted: boolean) {
    this.microphone?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }

  close() {
    this.microphone?.getTracks().forEach((track) => track.stop());
    this.connection?.close();
    this.speaker.srcObject = null;
    this.microphone = undefined;
    this.connection = undefined;
  }

  private enqueue(step: () => Promise<void>) {
    this.queue = this.queue.then(step).catch(() => {
      this.close();
      this.onEvent('failed');
    });
  }

  private async connect() {
    const connection = new RTCPeerConnection({
      iceServers: await callIceServers(this.callId),
      bundlePolicy: 'max-bundle',
    });
    this.connection = connection;
    connection.ontrack = (event) => {
      this.speaker.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      void this.speaker.play().catch(() => undefined);
    };
    const microphone = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.microphone = microphone;
    const [track] = microphone.getAudioTracks();
    if (!track) throw new Error('No microphone is available.');
    const transceiver = connection.addTransceiver(track, { direction: 'sendonly' });
    await createCallSession(this.callId);
    await connection.setLocalDescription(await connection.createOffer());
    const offer = await gatheredDescription(connection);
    const reply = await sendCallTracks(
      this.callId,
      publishTracksBody(offer, transceiver.mid ?? ''),
    );
    await applyReply(connection, reply);
  }

  private async followNow(call: CallRecord) {
    if (call.status === 'ended') {
      this.close();
      this.onEvent('ended');
      return;
    }
    const remote = ownerTrackFor(call);
    if (!remote || sameTrack(remote, this.received)) {
      if (!this.received) this.onEvent('waiting');
      return;
    }
    this.received = remote;
    await this.receive(remote);
    this.onEvent('connected');
  }

  private async receive(track: RemoteTrack) {
    const connection = this.connection;
    if (!connection) throw new Error('The call is not connected.');
    const reply = await sendCallTracks(this.callId, pullTracksBody(track));
    if (!reply.requiresRenegotiation) return;
    await applyReply(connection, reply);
    await connection.setLocalDescription(await connection.createAnswer());
    const answer = await gatheredDescription(connection);
    await renegotiateCall(this.callId, answerBody(answer));
  }
}
