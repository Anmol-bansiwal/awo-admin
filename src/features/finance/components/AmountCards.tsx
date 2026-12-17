import React from 'react';
import { formatCurrency } from '../../../utils/formatters';

/** A row of amounts. `undefined` while loading or when the request failed. */
export const AmountCards: React.FC<{ items: { label: string; value?: number }[] }> = ({ items }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {items.map(({ label, value }) => (
      <div
        key={label}
        className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-1.5 transition-colors"
      >
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </div>
        <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {formatCurrency(value)}
        </div>
      </div>
    ))}
  </div>
);
