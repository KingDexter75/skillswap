import { useEffect, useRef, useState } from 'react';
import { openMedia, VisioCall, type CallStatus } from '@/lib/visio';

export const useVisioCall = (sessionId: string) => {
  const [status, setStatus] = useState<CallStatus>('joining');
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const [screen, setScreen] = useState<MediaStream | null>(null);
  const [on, setOn] = useState({ audio: true, video: true });
  const call = useRef<VisioCall | null>(null);

  useEffect(() => {
    let left = false;
    let media: MediaStream | null = null;
    void openMedia().then((stream) => {
      media = stream;
      if (left) return stop(stream);
      setCamera(stream);
      const tracks = { audio: stream?.getAudioTracks()[0], video: stream?.getVideoTracks()[0] };
      setOn({ audio: Boolean(tracks.audio), video: Boolean(tracks.video) });
      call.current = new VisioCall(sessionId, tracks, { onStatus: setStatus, onRemote: setRemote });
    });
    return () => {
      left = true;
      call.current?.close();
      call.current = null;
      stop(media);
    };
  }, [sessionId]);

  // Quitter la salle pendant un partage doit aussi arrêter le partage.
  useEffect(() => () => stop(screen), [screen]);

  const toggle = (kind: 'audio' | 'video') => {
    const track = camera?.getTracks().find((t) => t.kind === kind);
    if (!track) return;
    track.enabled = !track.enabled;
    setOn((current) => ({ ...current, [kind]: track.enabled }));
  };

  const stopSharing = () => {
    setScreen(null);
    void call.current?.setVideo(camera?.getVideoTracks()[0] ?? null);
  };

  const share = async () => {
    if (screen) return stopSharing();
    // Fenêtre de choix fermée sans rien choisir : rien à partager.
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true }).catch(() => null);
    const track = stream?.getVideoTracks()[0];
    if (!stream || !track) return;
    if (!call.current) return stop(stream);
    track.onended = stopSharing;
    setScreen(stream);
    await call.current.setVideo(track);
  };

  return { status, remote, camera, screen, on, toggle, share };
};

const stop = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop());
