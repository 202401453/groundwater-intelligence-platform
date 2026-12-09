import React from 'react';

type ButtonAccent =
  | 'navy'
  | 'sky'
  | 'aqua'
  | 'mint'
  | 'lavender'
  | 'sage'
  | 'peach'
  | 'cream';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  accent?: ButtonAccent;
  size?: 'sm' | 'md';
  leftIcon?: React.ReactNode;
  loading?: boolean;
}

const PRIMARY_ACCENT_STYLES: Record<ButtonAccent, string> = {
  navy: 'bg-gradient-to-r from-[#165486] via-[#18768C] to-[#1D938B] text-white border-[#155080] shadow-[0_3px_10px_rgba(23,90,140,0.24)] hover:shadow-[0_6px_16px_rgba(23,90,140,0.32)] focus:ring-[#175A8C]/25',
  sky: 'bg-gradient-to-r from-[#1A5E96] via-[#1C829D] to-[#249A93] text-white border-[#18588D] shadow-[0_3px_10px_rgba(26,94,150,0.24)] hover:shadow-[0_6px_16px_rgba(26,94,150,0.32)] focus:ring-[#1A5E96]/25',
  aqua: 'bg-gradient-to-r from-[#157D84] via-[#1B9395] to-[#28A48F] text-white border-[#13747B] shadow-[0_3px_10px_rgba(21,125,132,0.24)] hover:shadow-[0_6px_16px_rgba(21,125,132,0.32)] focus:ring-[#157D84]/25',
  mint: 'bg-gradient-to-r from-[#197859] via-[#1F8F70] to-[#219C8E] text-white border-[#166E51] shadow-[0_3px_10px_rgba(25,120,89,0.24)] hover:shadow-[0_6px_16px_rgba(25,120,89,0.32)] focus:ring-[#197859]/25',
  lavender:
    'bg-gradient-to-r from-[#564596] via-[#4562AC] to-[#2B82A4] text-white border-[#4D3D88] shadow-[0_3px_10px_rgba(86,69,150,0.24)] hover:shadow-[0_6px_16px_rgba(86,69,150,0.32)] focus:ring-[#564596]/25',
  sage: 'bg-gradient-to-r from-[#2A6C4F] via-[#21826D] to-[#1D8D8B] text-white border-[#246146] shadow-[0_3px_10px_rgba(42,108,79,0.24)] hover:shadow-[0_6px_16px_rgba(42,108,79,0.32)] focus:ring-[#2A6C4F]/25',
  peach:
    'bg-gradient-to-r from-[#B35B30] via-[#C27238] to-[#BA8B40] text-white border-[#A4522A] shadow-[0_3px_10px_rgba(179,91,48,0.24)] hover:shadow-[0_6px_16px_rgba(179,91,48,0.32)] focus:ring-[#B35B30]/25',
  cream:
    'bg-gradient-to-r from-[#1D5A88] via-[#1A7D88] to-[#7D5B34] text-white border-[#1B537D] shadow-[0_3px_10px_rgba(29,90,136,0.24)] hover:shadow-[0_6px_16px_rgba(29,90,136,0.32)] focus:ring-[#1D5A88]/25',
};

const VARIANT_STYLES: Record<
  Exclude<NonNullable<ButtonProps['variant']>, 'primary'>,
  string
> = {
  secondary:
    'bg-gradient-to-r from-[#DEF5F0] via-[#E4F4FB] to-[#ECF8F1] text-[#125E61] border-[#9AD2CF] shadow-[0_2px_6px_rgba(27,142,153,0.12)] hover:from-[#CFEFE8] hover:to-[#D5ECF9] hover:border-[#78BFC2] hover:shadow-[0_4px_12px_rgba(27,142,153,0.2)] focus:ring-[#1B8E99]/20',
  outline:
    'bg-white/92 backdrop-blur-xs text-[#142836] border-[#C2D7E3] shadow-[0_1px_3px_rgba(20,40,54,0.05)] hover:bg-gradient-to-r hover:from-[#F2F9FD] hover:to-[#F2FAF6] hover:border-[#8AB9CE] hover:shadow-[0_3px_10px_rgba(23,90,140,0.1)] focus:ring-[#175A8C]/18',
  ghost:
    'bg-transparent text-[#455D6C] border-transparent hover:bg-[#E7F4F9]/80 hover:text-[#142836] focus:ring-[#175A8C]/15',
};

const SIZE_STYLES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-8.5 px-3 text-xs',
  md: 'h-9.5 px-4 text-sm',
};

export function Button({
  variant = 'primary',
  accent = 'sky',
  size = 'md',
  leftIcon,
  loading = false,
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const variantClasses =
    variant === 'primary'
      ? `${PRIMARY_ACCENT_STYLES[accent]} ring-1 ring-inset ring-white/25 hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0`
      : variant === 'secondary' || variant === 'outline'
        ? `${VARIANT_STYLES[variant]} hover:-translate-y-0.5 active:translate-y-0`
        : VARIANT_STYLES[variant];

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all duration-200 focus:outline-none focus:ring-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none whitespace-nowrap ${variantClasses} ${SIZE_STYLES[size]} ${className}`}
      {...rest}
    >
      {loading ? (
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        leftIcon
      )}
      {children}
    </button>
  );
}
