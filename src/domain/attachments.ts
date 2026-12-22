import type { Attachment } from '@/types/skillswap';

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const KINDS: Record<string, Attachment['kind']> = {
  pdf: 'pdf', png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', gif: 'image', doc: 'document', docx: 'document', pptx: 'document', xlsx: 'document', txt: 'document',
};

export const ACCEPTED_ATTACHMENTS = Object.keys(KINDS).map((e) => `.${e}`).join(',');

export const checkAttachment = (name: string, size: number): { kind: Attachment['kind'] } | { error: string } => {
  const kind = KINDS[name.split('.').pop()?.toLowerCase() ?? ''];
  if (!kind) return { error: 'Format non pris en charge (PDF, image, Word, PowerPoint, Excel ou texte).' };
  if (size > MAX_ATTACHMENT_BYTES) return { error: 'Le fichier dépasse 10 Mo.' };
  return { kind };
};

/** Nombre de messages chargés à la fois dans une conversation. */
export const MESSAGE_PAGE = 50;

export const VISIO_PREFIX = 'https://meet.skillswap.cm/';
