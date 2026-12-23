import { sendSignal } from './api';

export type CallStatus = 'joining' | 'waiting' | 'connecting' | 'connected' | 'failed' | 'refused' | 'replaced' | 'closed';
export type Tracks = Partial<Record<'audio' | 'video', MediaStreamTrack | null>>;
interface Listeners { onStatus: (status: CallStatus) => void; onRemote: (stream: MediaStream | null) => void }
interface Signal { round: number; sdp: RTCSessionDescriptionInit }

const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const GATHERING_MS = 2500;
const RETRY_MS = 5000;

/** Caméra et micro, ou ce que l'appareil accepte de donner. */
export const openMedia = async (): Promise<MediaStream | null> => {
  for (const wanted of [{ audio: true, video: true }, { audio: true }, { video: true }]) {
    try {
      return await navigator.mediaDevices.getUserMedia(wanted);
    } catch { /* appareil absent, occupé ou refusé : on demande moins */ }
  }
  return null;
};

const gathered = (pc: RTCPeerConnection) => new Promise<void>((resolve) => {
  const check = () => { if (pc.iceGatheringState === 'complete') resolve(); };
  pc.addEventListener('icegatheringstatechange', check);
  // Un serveur STUN injoignable ne doit pas retarder un appel possible sans lui.
  setTimeout(resolve, GATHERING_MS);
  check();
});

/** Appel direct entre deux navigateurs ; le serveur ne transmet que la mise en relation. */
export class VisioCall {
  private events?: EventSource;
  private pc?: RTCPeerConnection;
  private retry?: number;
  private round = 0;

  constructor(private readonly sessionId: string, private readonly tracks: Tracks, private readonly on: Listeners) {
    this.enter();
  }

  async setVideo(track: MediaStreamTrack | null) {
    this.tracks.video = track;
    await this.pc?.getTransceivers().find((t) => t.receiver.track.kind === 'video')?.sender.replaceTrack(track);
  }

  close() {
    window.clearTimeout(this.retry);
    this.events?.close();
    this.hangUp();
  }

  private enter = () => {
    this.close();
    const events = new EventSource(`/api/sessions/${this.sessionId}/visio`);
    this.events = events;
    const finish = (status: CallStatus) => () => { this.close(); this.on.onStatus(status); };
    const wait = () => { this.hangUp(); this.on.onStatus('waiting'); };
    events.onopen = wait;
    events.onerror = () => { if (events.readyState === EventSource.CLOSED) this.again('refused'); };
    events.addEventListener('left', wait);
    events.addEventListener('replaced', finish('replaced'));
    events.addEventListener('closed', finish('closed'));
    events.addEventListener('ready', (e) => this.start(JSON.parse(e.data as string) as { round: number; caller: boolean }));
    events.addEventListener('signal', (e) => this.answer(JSON.parse(e.data as string) as Signal));
  };

  private again(status: CallStatus) {
    this.on.onStatus(status);
    window.clearTimeout(this.retry);
    this.retry = window.setTimeout(this.enter, RETRY_MS);
  }

  private hangUp() {
    this.pc?.close();
    this.pc = undefined;
    this.on.onRemote(null);
  }

  private start({ round, caller }: { round: number; caller: boolean }) {
    this.hangUp();
    this.round = round;
    this.on.onStatus('connecting');
    const pc = new RTCPeerConnection(ICE);
    this.pc = pc;
    const remote = new MediaStream();
    pc.ontrack = ({ track }) => { remote.addTrack(track); this.on.onRemote(remote); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') this.on.onStatus('connected');
      // Un seul des deux relance : ensemble, ils se couperaient l'un l'autre.
      if (pc.connectionState === 'failed') { if (caller) this.again('failed'); else this.on.onStatus('failed'); }
    };
    if (!caller) return;
    pc.addTransceiver('audio');
    pc.addTransceiver('video');
    this.negotiate(pc);
  }

  private answer({ round, sdp }: Signal) {
    const { pc } = this;
    if (!pc || round !== this.round) return;
    pc.setRemoteDescription(sdp).then(() => { if (sdp.type === 'offer') this.negotiate(pc); }).catch(() => this.again('failed'));
  }

  private negotiate(pc: RTCPeerConnection) {
    const { round } = this;
    const describe = async () => {
      await Promise.all(pc.getTransceivers().map((t) => {
        t.direction = 'sendrecv';
        return t.sender.replaceTrack(this.tracks[t.receiver.track.kind as keyof Tracks] ?? null);
      }));
      await pc.setLocalDescription();
      await gathered(pc);
      if (this.pc === pc) await sendSignal(this.sessionId, { round, sdp: pc.localDescription! });
    };
    // Si l'appel a changé entre-temps, cet échec ne concerne plus personne.
    describe().catch(() => { if (this.pc === pc) this.again('failed'); });
  }
}
