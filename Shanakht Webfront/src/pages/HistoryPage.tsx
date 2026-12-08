import { useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Search, Trash2 } from 'lucide-react';
import { clearScanHistory, deleteHistoryEntry, getScanHistory } from '../services/historyStorage';
import { HistoryEntry, MediaModality, VerdictType } from '../types/forensics';

const VERDICT: Record<VerdictType, { label: string; dot: string }> = {
  synthetic: { label: 'Likely AI', dot: 'bg-bad' },
  inconclusive: { label: 'Inconclusive', dot: 'bg-warn' },
  authentic: { label: 'Likely authentic', dot: 'bg-ok' },
};

const FILTERS: { id: 'all' | MediaModality; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'image', label: 'Image' },
  { id: 'video', label: 'Video' },
  { id: 'audio', label: 'Audio' },
];

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => getScanHistory());
  const [query, setQuery] = useState('');
  const [modality, setModality] = useState<'all' | MediaModality>('all');

  const q = query.trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (modality !== 'all' && e.modality !== modality) return false;
    if (!q) return true;
    return e.fileName.toLowerCase().includes(q) || e.sha256.toLowerCase().includes(q) || e.title.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto max-w-[1280px] px-6 md:px-8 py-8 flex flex-col gap-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[36px] leading-[1.05]">History</h1>
          <p className="text-[14px] text-fg-2">
            {entries.length === 1 ? '1 check' : `${entries.length} checks`} saved in this browser
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearScanHistory();
              setEntries([]);
            }}
            className="btn btn-sm btn-ghost self-start md:self-auto hover:text-bad"
          >
            Clear history
          </button>
        )}
      </header>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <label className="relative w-full sm:max-w-[360px]">
          <span className="sr-only">Search</span>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-3 pointer-events-none" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or hash" className="input pl-9" />
        </label>
        <div className="segmented self-start" role="group" aria-label="Media type">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={modality === f.id} onClick={() => setModality(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel px-6 py-16 flex flex-col items-center text-center gap-4">
          <span className="w-10 h-10 rounded-[10px] bg-fg/[0.06] shadow-[inset_0_0_0_1px_var(--line)] flex items-center justify-center text-fg-2">
            <History size={18} strokeWidth={1.5} />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-[15px] font-medium">{entries.length === 0 ? 'No checks yet' : 'Nothing matches'}</p>
            <p className="text-[14px] text-fg-2 max-w-[360px]">
              {entries.length === 0
                ? 'Files you check and known cases you open in the workspace are listed here'
                : 'Try another name, hash or media type'}
            </p>
          </div>
          {entries.length === 0 && (
            <Link to="/app" className="btn btn-sm btn-secondary">
              Go to workspace
            </Link>
          )}
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-line text-[12px] text-fg-3">
                <th className="h-10 px-5 font-normal">File</th>
                <th className="h-10 px-4 font-normal w-24">Type</th>
                <th className="h-10 px-4 font-normal w-52">Verdict</th>
                <th className="h-10 px-4 font-normal w-48">Checked</th>
                <th className="h-10 px-5 font-normal w-32">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => {
                const v = VERDICT[entry.verdict];
                return (
                  <tr key={entry.id} className="h-16 border-b border-line last:border-0 hover:bg-fg/[0.02] transition-colors">
                    <td className="px-5">
                      <p className="text-[14px] text-fg truncate max-w-[420px]">{entry.fileName}</p>
                      <p className="font-mono text-[11px] text-fg-3">{entry.sha256.slice(0, 16)}</p>
                    </td>
                    <td className="px-4 text-[13px] text-fg-2 capitalize">{entry.modality}</td>
                    <td className="px-4">
                      <span className="inline-flex items-center gap-2 text-[13px] text-fg">
                        <span className={`w-1.5 h-1.5 rounded-full ${v.dot}`} />
                        <span className="font-mono tabular-nums w-9">{entry.syntheticProbability}%</span>
                        <span className="text-fg-2">{v.label}</span>
                      </span>
                    </td>
                    <td className="px-4 text-[13px] text-fg-2 tabular-nums">{dateFormat.format(new Date(entry.analyzedAt))}</td>
                    <td className="px-5">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/app/${entry.caseId ?? entry.id}`} className="btn btn-sm btn-ghost">
                          Open
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEntries(deleteHistoryEntry(entry.id))}
                          aria-label={`Delete ${entry.fileName}`}
                          className="btn btn-ghost btn-icon hover:text-bad"
                        >
                          <Trash2 size={16} strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
