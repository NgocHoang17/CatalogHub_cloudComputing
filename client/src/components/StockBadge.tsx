import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

interface StockBadgeProps {
  stock: number;
  variant?: 'table' | 'card';
}

export const StockBadge: React.FC<StockBadgeProps> = ({ stock, variant = 'table' }) => {
  if (stock > 10) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 ${
          variant === 'table' ? 'border border-emerald-200' : ''
        }`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        <span>{variant === 'table' ? `In Stock (${stock})` : `${stock} in stock`}</span>
      </span>
    );
  }

  if (stock > 0) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 ${
          variant === 'table' ? 'border border-amber-200' : ''
        }`}
      >
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
        <span>{variant === 'table' ? `Low Stock (${stock})` : `Only ${stock} left`}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 ${
        variant === 'table' ? 'border border-rose-200' : ''
      }`}
    >
      <XCircle className="w-3.5 h-3.5 text-rose-600" />
      <span>Out of Stock</span>
    </span>
  );
};
