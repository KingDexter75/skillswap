import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import type { ResourceFileType, ResourceItem } from '@/types/skillswap';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { downloadResource, resourceText, saveResource } from '@/lib/api';

interface Content { url?: string; text?: string; error?: string }

const load = async (id: string, type: ResourceFileType): Promise<Content> =>
  type === 'PDF' ? { url: URL.createObjectURL((await downloadResource(id)).blob) } : { text: await resourceText(id) };

const Body = ({ content, title }: { content: Content | null; title: string }) => {
  if (!content) return <p role="status" className="text-sm text-slate-600">Chargement du document…</p>;
  if (content.error) return <p role="alert" className="text-sm font-medium text-error">{content.error}</p>;
  if (content.url) return <iframe src={content.url} title={`Contenu de ${title}`} className="h-[60vh] w-full rounded-lg border border-base-300" />;
  if (!content.text) return <p className="text-sm text-slate-600">Ce document ne contient pas de texte lisible ici. Téléchargez-le pour le consulter.</p>;
  return (
    <>
      <p className="mb-3 text-xs text-slate-500">Texte seul, sans images ni mise en page. Téléchargez le document pour le voir en entier.</p>
      <p className="text-sm whitespace-pre-wrap text-ink-900">{content.text}</p>
    </>
  );
};

export const PreviewModal = ({ resource, onClose }: { resource: ResourceItem; onClose: () => void }) => {
  const { notify } = useToast();
  const { id, fileType } = resource;
  const [content, setContent] = useState<Content | null>(null);

  useEffect(() => {
    let closed = false;
    let url: string | undefined;
    void load(id, fileType).catch((e: Error): Content => ({ error: e.message })).then((loaded) => {
      url = loaded.url;
      if (!closed) setContent(loaded);
      else if (url) URL.revokeObjectURL(url);
    });
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, fileType]);

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={resource.title}
      description={`${resource.author} · ${resource.fileType} · ${resource.pages} page(s)`}
      footer={<button type="button" className="btn btn-primary" onClick={() => { saveResource(id).catch((e: Error) => notify(e.message, 'error')); }}><Download className="size-4" aria-hidden="true" /> Télécharger</button>}
    >
      <Body content={content} title={resource.title} />
    </Modal>
  );
};
