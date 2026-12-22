import { Skeleton, EmptyState, ErrorState } from './ui';

// columns: [{ header, render:(row)=>node, className }]
export default function DataTable({ columns, rows, loading, error, onRetry, empty, onRowClick, rowKey = '_id', skeletonRows = 6 }) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!loading && (!rows || rows.length === 0)) return empty || <EmptyState title="Nothing to show" text="No records match your filters." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead><tr>{columns.map((c, i) => <th key={i} className={`th ${c.headClass || ''}`}>{c.header}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {loading
            ? Array.from({ length: skeletonRows }).map((_, r) => <tr key={r}>{columns.map((c, i) => <td key={i} className="td"><Skeleton className="h-4 w-full max-w-[140px]" /></td>)}</tr>)
            : rows.map((row, idx) => (
              <tr key={(typeof rowKey === 'function' ? rowKey(row) : row[rowKey]) || idx} onClick={onRowClick ? () => onRowClick(row) : undefined} className={`transition ${onRowClick ? 'cursor-pointer hover:bg-slate-50/80' : 'hover:bg-slate-50/50'}`}>
                {columns.map((c, i) => <td key={i} className={`td ${c.className || ''}`}>{c.render(row)}</td>)}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
