import React from 'react';
import { History, ChevronRight, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetEquationHistory } from '../hooks/useQueries';

interface GraphHistoryProps {
  onLoadEquation: (eq: string) => void;
}

export function GraphHistory({ onLoadEquation }: GraphHistoryProps) {
  const { data: history, isLoading } = useGetEquationHistory();

  const sorted = history
    ? [...history].sort((a, b) => Number(b.timestamp - a.timestamp))
    : [];

  const formatTime = (ts: bigint) => {
    const ms = Number(ts) / 1_000_000;
    const date = new Date(ms);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="rounded border border-[oklch(0.32_0.10_255)] bg-[oklch(0.14_0.05_255)] overflow-hidden shadow-[0_0_16px_oklch(0.88_0.20_90/0.08)]">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[oklch(0.28_0.10_255)] bg-[oklch(0.12_0.04_255)]">
        <History className="w-4 h-4 text-[oklch(0.88_0.20_90)]" />
        <span className="text-xs font-mono text-[oklch(0.88_0.20_90)] uppercase tracking-widest font-semibold">
          Equation History
        </span>
        {sorted.length > 0 && (
          <span className="ml-auto text-[10px] font-mono text-[oklch(0.55_0.14_255)] bg-[oklch(0.18_0.07_255)] border border-[oklch(0.32_0.10_255)] px-1.5 py-0.5 rounded">
            {sorted.length}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="max-h-48 overflow-y-auto">
        {isLoading ? (
          <div className="p-3 space-y-2">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-9 w-full bg-[oklch(0.20_0.06_255)]" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <Clock className="w-6 h-6 text-[oklch(0.35_0.10_255)] mb-2" />
            <p className="text-xs font-mono text-[oklch(0.45_0.10_255)]">No equations saved yet</p>
            <p className="text-[10px] font-mono text-[oklch(0.35_0.08_255)] mt-1">
              Plot and save equations to see them here
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[oklch(0.22_0.07_255)]">
            {sorted.map((item, idx) => (
              <button
                key={idx}
                onClick={() => onLoadEquation(item.equation)}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[oklch(0.20_0.08_255)] group transition-all"
              >
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0 bg-[oklch(0.88_0.20_90)]"
                  style={{ boxShadow: '0 0 6px oklch(0.88 0.20 90 / 0.6)' }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-xs text-[oklch(0.85_0.16_90)] truncate group-hover:text-[oklch(0.93_0.20_90)] transition-colors">
                    {item.equation}
                  </p>
                  <p className="font-mono text-[10px] text-[oklch(0.45_0.10_255)] mt-0.5">
                    {formatTime(item.timestamp)}
                  </p>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[oklch(0.40_0.10_255)] group-hover:text-[oklch(0.88_0.20_90)] transition-colors flex-shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
