import React from 'react';
import { EmptyState, LoadingState } from './StateViews';

export default function Table({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  emptyTitle = 'No data available',
  emptyDescription = 'No matching records were found.',
  emptyActionLabel,
  onEmptyAction,
  onRowClick,
}) {
  if (loading) {
    return <LoadingState />;
  }

  if (!data.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-[#F8FAFC] text-[11px] font-bold text-slate-500 uppercase tracking-wide border-b border-[#E2E8F0]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`py-3 px-5 whitespace-nowrap ${
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0]">
          {data.map((row, rowIndex) => (
            <tr
              key={row[keyField] ?? rowIndex}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`hover:bg-slate-50/80 transition ${onRowClick ? 'cursor-pointer' : ''}`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`py-3.5 px-5 ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  } ${col.cellClassName || ''}`}
                >
                  {col.render ? col.render(row, rowIndex) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
