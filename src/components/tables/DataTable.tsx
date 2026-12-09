import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export type SortDirection = 'asc' | 'desc';

export interface TableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  keyExtractor: (row: T) => string;
  sortKey?: string;
  sortDirection?: SortDirection;
  onSort?: (key: string) => void;
  highlightRowKey?: string | null;
  onRowClick?: (row: T) => void;
  headerBgClass?: string;
  rowHoverClass?: string;
  borderClass?: string;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  sortKey,
  sortDirection,
  onSort,
  highlightRowKey,
  onRowClick,
  headerBgClass = 'bg-gradient-to-r from-[#E6F4FA] via-[#E9F7F2] to-[#F1EEFB]',
  rowHoverClass = 'hover:bg-[#F3FAFD]',
  borderClass = 'border-[#CFE1EC]',
}: DataTableProps<T>) {
  return (
    <div className={`overflow-x-auto rounded-xl border ${borderClass} bg-white/95`}>
      <table className="min-w-full divide-y divide-[#DCE8EF] text-left text-xs sm:text-[13px]">
        <thead className={headerBgClass}>
          <tr>
            {columns.map((col) => {
              const isSorted = sortKey === col.key;
              const alignClass =
                col.align === 'right'
                  ? 'text-right'
                  : col.align === 'center'
                    ? 'text-center'
                    : 'text-left';

              return (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-3.5 py-2.5 font-semibold text-[#2E4658] whitespace-nowrap select-none ${alignClass} ${col.className ?? ''}`}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[#152836] cursor-pointer ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.header}</span>
                      {isSorted ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-[#1A5C92]" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-[#1A5C92]" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-45" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EDF3F7] bg-white">
          {data.map((row) => {
            const rowKey = keyExtractor(row);
            const isHighlighted = highlightRowKey === rowKey;
            return (
              <tr
                key={rowKey}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors duration-100 ${
                  onRowClick ? 'cursor-pointer' : ''
                } ${isHighlighted ? 'bg-[#E5F3FC]' : rowHoverClass}`}
              >
                {columns.map((col) => {
                  const alignClass =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left';
                  return (
                    <td
                      key={col.key}
                      className={`px-3.5 py-2.5 text-[#152836] whitespace-nowrap ${alignClass} ${col.className ?? ''}`}
                    >
                      {col.render(row)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
