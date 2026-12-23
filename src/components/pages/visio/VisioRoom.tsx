import { useEffect, useRef } from 'react';
import { LogOut, Mic, MicOff, MonitorUp, Video, VideoOff } from 'lucide-react';
import type { SessionItem } from '@/types/skillswap';
import { useVisioCall } from '@/hooks/useVisioCall';
import type { CallStatus } from '@/lib/visio';
import { cx } from '@/lib/format';

const statusText = (status: CallStatus, partner: string): string => ({
  joining: 'Autorisez la caméra et le micro pour entrer dans la salle…',
  waiting: `En attente de ${partner}…`,
  connecting: `Connexion à ${partner}…`,
  connected: '',
  failed: 'La liaison vidéo ne passe pas. Nouvel essai en cours ; si cela persiste, changez de réseau (partage de connexion mobile, par exemple).',
  refused: 'La salle ne répond pas. Nouvel essai dans quelques secondes…',
  replaced: 'Vous avez rejoint cette visio dans un autre onglet ou sur un autre appareil.',
  closed: 'La salle est fermée.',
})[status];

const Screen = ({ stream, muted, className, label }: { stream: MediaStream | null; muted?: boolean; className: string; label: string }) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (ref.current) ref.current.srcObject = stream; }, [stream]);
  return <video ref={ref} autoPlay playsInline muted={muted} className={className} aria-label={label} />;
};

const missing = (camera: MediaStream | null): string | null => {
  if (!window.isSecureContext) return 'Votre navigateur n’autorise la caméra et le micro que sur une adresse sécurisée (https). Vous pouvez seulement regarder et écouter.';
  const absent = [!camera?.getAudioTracks().length && 'le micro', !camera?.getVideoTracks().length && 'la caméra'].filter(Boolean).join(' et ');
  return absent && `Votre navigateur n’a pas pu ouvrir ${absent}. Vérifiez l’autorisation dans la barre d’adresse, puis rechargez la page.`;
};

export const VisioRoom = ({ session, onLeave }: { session: SessionItem; onLeave: () => void }) => {
  const { status, remote, camera, screen, on, toggle, share } = useVisioCall(session.id);
  const problem = status !== 'joining' && missing(camera);
  const controls = [
    { label: on.audio ? 'Couper le micro' : 'Activer le micro', icon: on.audio ? Mic : MicOff, active: on.audio, run: () => toggle('audio'), disabled: !camera?.getAudioTracks().length },
    { label: on.video ? 'Couper la caméra' : 'Activer la caméra', icon: on.video ? Video : VideoOff, active: on.video, run: () => toggle('video'), disabled: !camera?.getVideoTracks().length },
    // Les téléphones ne savent pas partager leur écran depuis un site.
    ...(navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices
      ? [{ label: screen ? 'Arrêter le partage' : 'Partager l’écran', icon: MonitorUp, active: !screen, run: () => void share(), disabled: status === 'joining' }] : []),
  ];

  return (
    <>
      {problem && <p className="alert alert-warning text-sm" role="alert">{problem}</p>}
      <div className="relative h-[60vh] min-h-80 overflow-hidden rounded-2xl bg-slate-900">
        <Screen stream={remote} className="size-full object-contain" label={`Vidéo de ${session.partnerName}`} />
        <span className="absolute left-3 top-3 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">{session.partnerName}</span>
        {status !== 'connected' && <p className="absolute inset-0 grid place-items-center p-8 text-center text-sm text-white" role="status">{statusText(status, session.partnerName)}</p>}
        <div className="absolute bottom-3 right-3 h-24 w-32 overflow-hidden rounded-xl border-2 border-white/70 bg-slate-800 sm:h-32 sm:w-44">
          <Screen stream={screen ?? camera} muted className={cx('size-full object-cover', !screen && '-scale-x-100')} label="Votre vidéo" />
          <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 text-xs text-white">Vous</span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {controls.map(({ label, icon: Icon, active, run, disabled }) => (
          <button key={label} type="button" className={cx('btn btn-circle btn-lg', active ? 'btn-outline border-base-300' : 'btn-primary')} onClick={run} disabled={disabled} aria-label={label} title={label}>
            <Icon className="size-5" aria-hidden="true" />
          </button>
        ))}
        <button type="button" className="btn btn-error btn-lg text-white" onClick={onLeave}><LogOut className="size-5" aria-hidden="true" /> Quitter</button>
      </div>
    </>
  );
};
