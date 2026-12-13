import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';
import { GLOSSARY, type GlossaryEntry } from '../lib/glossary';

interface InfoTooltipProps {
  term: string;
  custom?: GlossaryEntry;
  children?: React.ReactNode;
  iconOnly?: boolean;
  iconClassName?: string;
}

export function InfoTooltip({
  term,
  custom,
  children,
  iconOnly = false,
  iconClassName = '',
}: InfoTooltipProps) {
  const entry = custom ?? GLOSSARY[term];
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placeBelow: boolean }>({
    top: 0,
    left: 0,
    placeBelow: false,
  });

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 276;
    const margin = 12;

    let left = rect.left + rect.width / 2 - tooltipWidth / 2;
    if (left < margin) left = margin;
    if (left + tooltipWidth > window.innerWidth - margin) {
      left = window.innerWidth - margin - tooltipWidth;
    }

    const placeBelow = rect.top < 150;
    const top = placeBelow ? rect.bottom + 8 : rect.top - 8;
    setCoords({ top, left, placeBelow });
  }, []);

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
  }, [open, updatePosition]);

  if (!entry) {
    return children ? <>{children}</> : null;
  }

  const handleOpen = () => {
    updatePosition();
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={handleOpen}
        onMouseLeave={handleClose}
        onFocus={handleOpen}
        onBlur={handleClose}
        onClick={(e) => {
          if (iconOnly) {
            e.stopPropagation();
            if (open) {
              handleClose();
            } else {
              handleOpen();
            }
          }
        }}
        className={`inline-flex items-center ${
          iconOnly ? 'cursor-help' : 'cursor-help'
        }`}
      >
        {children ?? (
          <Info
            className={`h-3 w-3 text-[#6E7681] transition-colors hover:text-[#C9D1D9] ${iconClassName}`}
            aria-label={`Explain ${entry.title}`}
          />
        )}
      </span>

      {open &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 276,
              transform: coords.placeBelow ? 'translateY(0)' : 'translateY(-100%)',
            }}
            className="pointer-events-none z-[90] rounded-lg border border-white/[0.14] bg-[#161B24]/98 p-3 text-left shadow-2xl backdrop-blur-md"
          >
            <div className="text-[11px] font-semibold text-[#F0F6FC]">
              {entry.title}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#C9D1D9]">
              {entry.body}
            </p>
            {entry.benchmark && (
              <div className="mt-2 border-t border-white/[0.08] pt-1.5 font-mono text-[10px] leading-snug text-[#8B949E]">
                {entry.benchmark}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
