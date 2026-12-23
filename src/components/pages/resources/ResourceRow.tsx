import { Check, Clock3, Coins, Download, FileSpreadsheet, FileText, FileType2, Presentation, Star, User, XCircle } from 'lucide-react';
import type { ResourceFileType, ResourceItem } from '@/types/skillswap';
import { ME } from '@/lib/me';
import { hasBought, resourcePrice } from '@/domain/rewards';
import { useAppData } from '@/context/AppData';
import { useWallet } from '@/hooks/useWallet';
import { useToast } from '@/components/ui/Toast';
import { cx, decimalFr, integerFr, shortDate } from '@/lib/format';

const FILE_STYLE: Record<ResourceFileType, { icon: typeof FileText; tone: string; label: string }> = {
  PDF: { icon: FileText, tone: 'bg-red-50 text-red-700', label: 'PDF' },
  DOC: { icon: FileType2, tone: 'bg-sky-50 text-sky-700', label: 'DOC / Word' },
  DOCX: { icon: FileType2, tone: 'bg-sky-50 text-sky-700', label: 'DOCX / Word' },
  TXT: { icon: FileText, tone: 'bg-slate-100 text-slate-600', label: 'TXT' },
  PPTX: { icon: Presentation, tone: 'bg-orange-50 text-orange-700', label: 'PPTX' },
  XLSX: { icon: FileSpreadsheet, tone: 'bg-emerald-50 text-emerald-700', label: 'XLSX / Excel' },
};

const UNIT: Partial<Record<ResourceFileType, string>> = { PPTX: 'diapositives', XLSX: 'feuilles' };

interface Props {
  resource: ResourceItem;
  downloading: boolean;
  downloaded: boolean;
  onDownload: () => void;
}

const Action = ({ resource: r, downloading, downloaded, onDownload }: Props) => {
  const { ledger, dispatch } = useAppData();
  const { available } = useWallet();
  const { notify } = useToast();
  if (r.status === 'pending') return <span className="badge gap-1 border-0 bg-amber-50 font-semibold text-amber-700"><Clock3 className="size-3.5" aria-hidden="true" /> En attente de validation</span>;
  const bought = hasBought(ledger, r.id, ME);
  if (r.status === 'rejected' && !bought) return <span className="badge gap-1 border-0 bg-red-50 font-semibold text-red-700"><XCircle className="size-3.5" aria-hidden="true" /> Refusée</span>;
  const price = resourcePrice(r.pages);
  if (r.authorId !== ME && !bought) {
    const short = available < price;
    return (
      <span className="flex flex-col items-stretch gap-1 sm:items-end">
        <button type="button" className="btn btn-primary btn-sm" disabled={short} onClick={async () => {
          if (await dispatch({ type: 'resource/buy', id: r.id })) notify(`« ${r.title} » obtenue : ${price} SkillCoins versés à ${r.author}.`);
        }}>
          <Coins className="size-4" aria-hidden="true" /> Obtenir <span className="sr-only">{r.title}</span> pour {price} SkillCoins
        </button>
        {short && <span className="text-xs text-error">Solde insuffisant ({available})</span>}
      </span>
    );
  }
  return (
    <button type="button" className={cx('btn btn-sm', downloaded ? 'btn-outline border-success text-success' : 'btn-primary')} onClick={onDownload} disabled={downloading} aria-label={`Télécharger ${r.title}`}>
      {downloading ? <span className="loading loading-spinner loading-xs" /> : downloaded ? <Check className="size-4" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
      {downloaded ? 'Téléchargé' : 'Télécharger'}
    </button>
  );
};

export const ResourceRow = (props: Props) => {
  const r = props.resource;
  const style = FILE_STYLE[r.fileType];
  const Icon = style.icon;
  return (
    <li className="card-surface flex flex-col gap-4 p-4 transition hover:border-brand-200 sm:flex-row sm:items-center">
      <span className={cx('grid size-14 shrink-0 place-items-center rounded-xl', style.tone)}>
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cx('badge badge-sm border-0 font-bold', style.tone)}>{style.label}</span>
          <span className="badge badge-sm border border-base-300 bg-base-100 text-slate-600">{r.subject}</span>
          {r.authorId === ME && <span className="badge badge-sm border-0 bg-brand-50 text-brand-700">Votre ressource</span>}
        </div>
        <h3 className="mt-1.5 font-bold text-ink-900">{r.title}</h3>
        <p className="line-clamp-1 text-sm text-slate-500">{r.description}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><User className="size-3.5" aria-hidden="true" />{r.author}</span>
          <span>{r.pages} {UNIT[r.fileType] ?? 'pages'} · {decimalFr(r.sizeMb)} Mo</span>
          <span className="inline-flex items-center gap-1"><Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />{r.rating > 0 ? decimalFr(r.rating) : 'Nouveau'}</span>
          <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden="true" />{integerFr(r.downloads)}</span>
          <span>{shortDate(r.uploadedAt)}</span>
        </div>
      </div>
      <Action {...props} />
    </li>
  );
};
