import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { FileUp, FileText, X } from 'lucide-react';
import type { ResourceFileType } from '@/types/skillswap';
import { Modal } from '@/components/ui/Modal';
import { uid, useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';
import { subjectsList } from '@/data/catalog';
import { publishReward } from '@/domain/rewards';
import { uploadFile } from '@/lib/api';
import { todayIso } from '@/lib/format';

const ACCEPTED: Record<string, ResourceFileType> = { pdf: 'PDF', doc: 'DOC', docx: 'DOCX', txt: 'TXT', pptx: 'PPTX', xlsx: 'XLSX' };
const PAGE_UNIT: Partial<Record<ResourceFileType, string>> = { PPTX: 'diapositives', XLSX: 'feuilles' };

export const AddResourceModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { dispatch, profile } = useAppData();
  const { notify } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string>(subjectsList[0]);
  const [description, setDescription] = useState('');
  const [pages, setPages] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const fileType = file ? ACCEPTED[file.name.split('.').pop()?.toLowerCase() ?? ''] : undefined;
  const unit = (fileType && PAGE_UNIT[fileType]) ?? 'pages';

  const pick = (f: File | undefined) => {
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ACCEPTED[ext]) {
      setError('Format non pris en charge. Utilisez PDF, DOC, DOCX, TXT, PPTX ou XLSX.');
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError('Le fichier dépasse 20 Mo.');
      return;
    }
    setError('');
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const onDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files[0]);
  };

  const reset = () => {
    setFile(null);
    setTitle('');
    setDescription('');
    setPages(1);
    setError('');
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setError('Veuillez sélectionner un fichier.');
      return;
    }
    if (!Number.isInteger(pages) || pages < 1 || pages > 500) {
      setError('Indiquez un nombre de pages entre 1 et 500.');
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'pdf';
    setSending(true);
    const stored = await uploadFile('document', file).catch((e: Error) => setError(e.message));
    setSending(false);
    if (!stored) return;
    const sizeMb = Math.max(0.1, Math.round((file.size / (1024 * 1024)) * 10) / 10);
    const added = await dispatch({ type: 'resource/add', resource: {
      fileId: stored.id,
      id: uid('rs'),
      title: title.trim() || file.name,
      subject,
      author: profile.shortName,
      authorId: '',
      status: 'pending',
      fileType: ACCEPTED[ext] ?? 'PDF',
      pages,
      sizeMb,
      rating: 0,
      downloads: 0,
      uploadedAt: todayIso(),
      description: description.trim() || 'Ressource partagée par la communauté SkillSwap.',
    } });
    if (!added) return;
    notify(`Ressource envoyée : vous recevrez ${publishReward(pages)} SkillCoins après validation par un modérateur.`);
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title="Ajouter une ressource"
      description="Partagez vos cours, fiches et TP avec la communauté."
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={() => { reset(); onClose(); }}>Annuler</button>
          <button type="submit" form="add-resource-form" className="btn btn-primary" disabled={sending}>{sending ? 'Envoi en cours…' : 'Publier'}</button>
        </>
      }
    >
      <form id="add-resource-form" className="space-y-4" onSubmit={(e) => void submit(e)}>
        <input ref={inputRef} type="file" accept=".pdf,.doc,.docx,.txt,.pptx,.xlsx" className="hidden" onChange={(e) => pick(e.target.files?.[0])} aria-label="Choisir un fichier" />
        {file ? (
          <div className="flex items-center gap-3 rounded-xl border border-base-300 p-3">
            <span className="grid size-10 place-items-center rounded-lg bg-brand-100 text-brand-700"><FileText className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} Ko</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => setFile(null)} aria-label="Retirer le fichier"><X className="size-4" /></button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex w-full flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${dragging ? 'border-brand-600 bg-brand-50' : 'border-base-300 hover:border-brand-500 hover:bg-base-200'}`}
          >
            <FileUp className="size-8 text-brand-600" aria-hidden="true" />
            <span className="mt-2 text-sm font-semibold text-ink-900">Glissez-déposez votre fichier ou cliquez pour parcourir</span>
            <span className="mt-1 text-xs text-slate-500">PDF, DOC, DOCX, TXT, PPTX ou XLSX — 20 Mo maximum</span>
          </button>
        )}
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Titre</span>
          <input className="input w-full" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Fiches de révision — Probabilités" required />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Matière</span>
          <select className="select w-full" value={subject} onChange={(e) => setSubject(e.target.value)}>
            {subjectsList.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Description</span>
          <textarea className="textarea h-20 w-full" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Contenu, niveau, chapitres couverts…" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Nombre de {unit}</span>
          <input type="number" min={1} max={500} className="input w-full" value={pages} onChange={(e) => setPages(Number(e.target.value))} aria-label="Nombre de pages" />
          <span className="mt-1 block text-xs text-slate-500">Vérifié par un modérateur. Gain prévu : {publishReward(pages)} SkillCoins (2 par page, 60 maximum).</span>
        </label>
        {error && <p className="text-sm font-medium text-error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
};
