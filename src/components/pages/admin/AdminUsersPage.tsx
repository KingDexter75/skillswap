import { useMemo, useState } from 'react';
import { Ban, Search, UserCheck, Users } from 'lucide-react';
import type { AdminUserRow } from '@/types/skillswap';
import { adminStats, adminUsers } from '@/data/mockData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { cx, integerFr, shortDate } from '@/lib/format';
import { InstitutionsPanel } from './InstitutionsPanel';

const USER_STATUS_TONE: Record<AdminUserRow['status'], string> = {
  Actif: 'bg-emerald-50 text-emerald-700',
  Suspendu: 'bg-red-50 text-red-700',
  'En attente': 'bg-amber-50 text-amber-700',
};

export const AdminUsersPage = () => {
  const { notify } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>(adminUsers);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'' | AdminUserRow['status']>('');

  const list = useMemo(
    () => users.filter((u) => (!status || u.status === status) && `${u.name} ${u.email} ${u.university}`.toLowerCase().includes(query.toLowerCase())),
    [users, query, status],
  );

  const setUserStatus = (id: string, next: AdminUserRow['status']) => {
    setUsers((l) => l.map((u) => (u.id === id ? { ...u, status: next } : u)));
    notify(next === 'Suspendu' ? 'Utilisateur suspendu.' : 'Utilisateur activé.');
  };

  return (
    <>
      <PageHeader title="Utilisateurs et établissements" subtitle={`${integerFr(adminStats.studentsCount)} étudiants inscrits sur la plateforme.`} />
      <div className="card-surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-base-300 p-4 sm:flex-row">
          <label className="input input-sm w-full sm:max-w-xs">
            <Search className="size-4 text-slate-500" aria-hidden="true" />
            <input type="search" placeholder="Nom, email, université…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher un utilisateur" />
          </label>
          <select className="select select-sm w-full sm:w-48" value={status} onChange={(e) => setStatus(e.target.value as '' | AdminUserRow['status'])} aria-label="Statut">
            <option value="">Tous les statuts</option>
            <option>Actif</option>
            <option>En attente</option>
            <option>Suspendu</option>
          </select>
        </div>
        {list.length === 0 ? (
          <div className="p-6"><EmptyState icon={Users} title="Aucun utilisateur" description="Aucun compte ne correspond à cette recherche." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-cards">
              <thead>
                <tr className="text-slate-500">
                  <th>Étudiant</th>
                  <th className="hidden xl:table-cell">Université</th>
                  <th>Statut</th>
                  <th className="hidden sm:table-cell">Sessions</th>
                  <th className="hidden xl:table-cell">Inscription</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id} className="hover:bg-base-200/60">
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar initials={u.initials} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink-900">{u.name}</p>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Université" className="hidden text-sm xl:table-cell">{u.university}</td>
                    <td data-label="Statut"><span className={cx('badge badge-sm border-0 font-semibold', USER_STATUS_TONE[u.status])}>{u.status}</span></td>
                    <td data-label="Sessions" className="hidden sm:table-cell">{u.sessions}</td>
                    <td data-label="Inscription" className="hidden text-sm xl:table-cell">{shortDate(u.joinedAt)}</td>
                    <td className="text-right">
                      {u.status === 'Suspendu' || u.status === 'En attente' ? (
                        <button type="button" className="btn btn-ghost btn-xs text-success" onClick={() => setUserStatus(u.id, 'Actif')}>
                          <UserCheck className="size-3.5" aria-hidden="true" /> Activer
                        </button>
                      ) : (
                        <button type="button" className="btn btn-ghost btn-xs text-error" onClick={() => setUserStatus(u.id, 'Suspendu')}>
                          <Ban className="size-3.5" aria-hidden="true" /> Suspendre
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <InstitutionsPanel />
    </>
  );
};
