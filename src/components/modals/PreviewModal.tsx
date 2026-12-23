import { useCallback } from 'react';
import { Download } from 'lucide-react';
import type { ResourceItem } from '@/types/skillswap';
import { useToast } from '@/components/ui/Toast';
import { downloadResource, resourceText, saveResource } from '@/lib/api';
import { FilePreview, type Content } from './FilePreview';

export const PreviewModal = ({ resource, onClose }: { resource: ResourceItem; onClose: () => void }) => {
  const { notify } = useToast();
  const { id, fileType } = resource;
  const load = useCallback(async (): Promise<Content> => (fileType === 'PDF' ? { pdf: (await downloadResource(id)).blob } : { text: await resourceText(id) }), [id, fileType]);

  return (
    <FilePreview
      title={resource.title}
      description={`${resource.author} · ${resource.fileType} · ${resource.pages} page(s)`}
      load={load}
      onClose={onClose}
      download={<button type="button" className="btn btn-primary" onClick={() => { saveResource(id).catch((e: Error) => notify(e.message, 'error')); }}><Download className="size-4" aria-hidden="true" /> Télécharger</button>}
    />
  );
};
