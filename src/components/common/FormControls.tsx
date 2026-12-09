import React from 'react';
import { InfoTooltip } from './InfoTooltip';

interface FieldWrapperProps {
  label: string;
  htmlFor?: string;
  tooltip?: string;
  error?: string;
  children: React.ReactNode;
}

export function FieldWrapper({
  label,
  htmlFor,
  tooltip,
  error,
  children,
}: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-xs font-semibold text-[#3C5566] inline-flex items-center gap-1"
      >
        <span>{label}</span>
        {tooltip && <InfoTooltip title={label} content={tooltip} />}
      </label>
      {children}
      {error && <p className="text-[11px] font-medium text-[#B84032]">{error}</p>}
    </div>
  );
}

export const SELECT_CLASS =
  'hydro-select h-9.5 w-full rounded-xl border border-[#C6DCE7] bg-white/95 px-3 text-sm text-[#142836] shadow-[inset_0_1px_2px_rgba(20,40,54,0.03),0_1px_2px_rgba(23,90,140,0.04)] transition-all duration-150 hover:border-[#8AB9CE] hover:bg-white focus:outline-none focus:border-[#1B8E99] focus:ring-3 focus:ring-[#1B8E99]/18 disabled:bg-[#EFF4F7] disabled:text-[#697F8D] cursor-pointer';

export const INPUT_CLASS =
  'h-9.5 w-full rounded-xl border border-[#C6DCE7] bg-white/95 px-3 text-sm text-[#142836] shadow-[inset_0_1px_2px_rgba(20,40,54,0.03),0_1px_2px_rgba(23,90,140,0.04)] transition-all duration-150 hover:border-[#8AB9CE] hover:bg-white focus:outline-none focus:border-[#1B8E99] focus:ring-3 focus:ring-[#1B8E99]/18 disabled:bg-[#EFF4F7] disabled:text-[#697F8D]';
