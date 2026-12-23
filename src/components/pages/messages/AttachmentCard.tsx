import { useCallback, useState } from 'react';
import { Download, Eye, FileText, Image as ImageIcon, Paperclip } from 'lucide-react';
import type { Attachment } from '@/types/skillswap';
import { FilePreview, type Content } from '@/components/modals/FilePreview';
import { fetchFile, fileText } from '@/lib/api';
import { cx } from '@/lib/format';

const ICON = { pdf: FileText, image: ImageIcon, document: Paperclip } as const;

const AttachmentPreview = ({ file: { name, kind }, url, size, onClose }: { file: Attachment; url: string; size: string; onClose: () => void }) => {
  const load = useCallback(async (): Promise<Content> => {
    if (kind === 'image') return { image: url };
    return kind === 'pdf' ? { pdf: await fetchFile(url) } : { text: await fileText(url) };
  }, [kind, url]);
  return (
    <FilePreview
      title={name}
      description={size}
      load={load}
      onClose={onClose}
      download={<a href={url} download={name} className="btn btn-primary"><Download className="size-4" aria-hidden="true" /> Télécharger</a>}
    />
  );
};

export const AttachmentCard = ({ file, fromMe }: { file: Attachment; fromMe: boolean }) => {
  const { name, kind, url } = file;
  const [open, setOpen] = useState(false);
  const Icon = ICON[kind];
  const size = `${kind.toUpperCase()} · ${(file.size / 1024).toFixed(0)} Ko`;
  const action = cx('btn btn-ghost btn-sm btn-square', fromMe && 'text-white hover:bg-white/20');
  return (
    <div className="mb-1">
      {kind === 'image' && url && (
        <button type="button" className="mb-1 block cursor-zoom-in" onClick={() => setOpen(true)} aria-label={`Agrandir ${name}`}>
          {/* Hauteur réservée : la conversation ne saute pas quand l'image arrive. */}
          <img src={url} alt={name} loading="lazy" decoding="async" className="h-48 max-w-full rounded-lg object-contain" />
        </button>
      )}
      <div className={cx('flex items-center gap-2 rounded-lg p-2', fromMe ? 'bg-white/15' : 'bg-base-200')}>
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{name}</span>
          <span className="block text-xs opacity-75">{size}</span>
        </span>
        {url && (
          <>
            <button type="button" className={action} onClick={() => setOpen(true)} aria-label={`Aperçu de ${name}`} title="Aperçu"><Eye className="size-4" aria-hidden="true" /></button>
            <a href={url} download={name} className={action} aria-label={`Télécharger ${name}`} title="Télécharger"><Download className="size-4" aria-hidden="true" /></a>
          </>
        )}
      </div>
      {open && url && <AttachmentPreview file={file} url={url} size={size} onClose={() => setOpen(false)} />}
    </div>
  );
};
