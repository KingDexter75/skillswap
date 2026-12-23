import { useState } from 'react';
import { Search } from 'lucide-react';
import { useAppData } from '@/context/AppData';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { Pager, usePager } from '@/components/ui/Pager';

export const NewConversationModal = ({ onPick, onClose }: { onPick: (studentId: string) => void; onClose: () => void }) => {
  const { peers, conversations } = useAppData();
  const [query, setQuery] = useState('');
  const known = new Set(conversations.map((c) => c.partnerId));
  const q = query.trim().toLowerCase();
  const list = peers.filter((p) => !known.has(p.id) && `${p.fullName} ${p.field} ${p.university}`.toLowerCase().includes(q));
  const { shown, ...pager } = usePager(list, 8, q);
  return (
    <Modal open onClose={onClose} title="Nouvelle discussion" description="Les étudiants avec qui vous n'avez jamais discuté.">
      <label className="input w-full">
        <Search className="size-4 text-slate-500" aria-hidden="true" />
        <input type="search" placeholder="Nom, filière, établissement…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher un étudiant" />
      </label>
      {list.length === 0 && <p className="mt-4 text-sm text-slate-600">{q ? 'Aucun étudiant trouvé.' : 'Vous avez déjà une discussion avec tous les étudiants.'}</p>}
      <ul className="mt-3 divide-y divide-base-300">
        {shown.map((p) => (
          <li key={p.id}>
            <button type="button" className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition hover:bg-base-200" onClick={() => onPick(p.id)}>
              <Avatar initials={p.initials} src={p.photoUrl} size="sm" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">{p.shortName}</span>
                <span className="block truncate text-xs text-slate-600">{p.field} · {p.university}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Pager {...pager} label="Pages des étudiants" />
    </Modal>
  );
};
