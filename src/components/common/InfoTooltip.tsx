import { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { createPortal } from 'react-dom';

interface InfoTooltipProps {
  title?: string;
  content: string;
}

export function InfoTooltip({ title, content }: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const updatePosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const tooltipWidth = 260;
    const rawLeft = rect.left + rect.width / 2 - tooltipWidth / 2;
    const clampedLeft = Math.max(
      12,
      Math.min(window.innerWidth - tooltipWidth - 12, rawLeft)
    );
    const placeBelow = rect.top < 120;
    const top = placeBelow ? rect.bottom + 8 : rect.top - 8;
    setCoords({ top, left: clampedLeft });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const placeBelow =
    buttonRef.current !== null &&
    buttonRef.current.getBoundingClientRect().top < 120;

  return (
    <span
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => {
        updatePosition();
        setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          updatePosition();
          setOpen((prev) => !prev);
        }}
        onFocus={() => {
          updatePosition();
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        aria-label={title ? `Information about ${title}` : 'More information'}
        className="inline-flex items-center justify-center rounded-full text-[#697F8D] hover:text-[#175A8C] focus:outline-none focus:ring-2 focus:ring-[#1B8E99]/30 cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: '260px',
              transform: placeBelow ? 'translateY(0)' : 'translateY(-100%)',
            }}
            className="z-[9999] rounded-xl border border-[#C6DCE8] bg-white/98 backdrop-blur-md p-3 text-left text-xs leading-relaxed text-[#142836] shadow-[0_10px_28px_rgba(20,40,54,0.14)] pointer-events-none"
          >
            {title && (
              <span className="block font-semibold text-[#175A8C] mb-0.5">
                {title}
              </span>
            )}
            <span className="block text-[#455D6C] font-normal">{content}</span>
          </span>,
          document.body
        )}
    </span>
  );
}
