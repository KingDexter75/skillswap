import { useEffect, useState, type ReactNode } from 'react';
import { Modal } from '@/components/ui/Modal';

export interface Content { image?: string; pdf?: Blob; text?: string }
type Shown = Omit<Content, 'pdf'> & { url?: string; error?: string };

const Body = ({ content, title }: { content: Shown | null; title: string }) => {
  if (!content) return <p role="status" className="text-sm text-slate-600">Chargement du document…</p>;
  if (content.error) return <p role="alert" className="text-sm font-medium text-error">{content.error}</p>;
  if (content.image) return <img src={content.image} alt={title} className="mx-auto max-h-[60vh] max-w-full object-contain" />;
  if (content.url) return <iframe src={content.url} title={`Contenu de ${title}`} className="h-[60vh] w-full rounded-lg border border-base-300" />;
  if (!content.text) return <p className="text-sm text-slate-600">Ce document ne contient pas de texte lisible ici. Téléchargez-le pour le consulter.</p>;
  return (
    <>
      <p className="mb-3 text-xs text-slate-500">Texte seul, sans images ni mise en page. Téléchargez le document pour le voir en entier.</p>
      <p className="text-sm whitespace-pre-wrap text-ink-900">{content.text}</p>
    </>
  );
};

interface FilePreviewProps { title: string; description: string; load: () => Promise<Content>; download: ReactNode; onClose: () => void }

/** `load` doit rester la même fonction d'un rendu à l'autre : une nouvelle recharge le fichier. */
export const FilePreview = ({ title, description, load, download, onClose }: FilePreviewProps) => {
  const [content, setContent] = useState<Shown | null>(null);

  useEffect(() => {
    let closed = false;
    let url: string | undefined;
    load().then(({ pdf, ...rest }) => {
      if (closed) return;
      url = pdf && URL.createObjectURL(pdf);
      setContent({ ...rest, url });
    }).catch((e: Error) => { if (!closed) setContent({ error: e.message }); });
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [load]);

  return (
    <Modal open onClose={onClose} size="xl" title={title} description={description} footer={download}>
      <Body content={content} title={title} />
    </Modal>
  );
};
