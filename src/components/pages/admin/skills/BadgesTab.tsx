import { BADGE_RULES } from '@/domain/badges';
import { useAppData } from '@/context/AppData';

export const BadgesTab = () => {
  const { disabledBadges, dispatch } = useAppData();
  return (
    <div className="card-surface overflow-x-auto">
      <table className="table table-cards">
        <thead><tr className="text-slate-500"><th>Badge</th><th>Condition d'obtention</th><th className="text-right">Actif</th></tr></thead>
        <tbody>
          {BADGE_RULES.map((b) => (
            <tr key={b.id}>
              <td className="font-semibold text-ink-900">{b.label}</td>
              <td className="text-sm text-slate-600">{b.description}</td>
              <td data-label="Actif" className="text-right">
                <input type="checkbox" className="toggle toggle-primary" checked={!disabledBadges.includes(b.id)} onChange={() => void dispatch({ type: 'badge/toggle', id: b.id, enabled: disabledBadges.includes(b.id) })} aria-label={`Activer le badge ${b.label}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
