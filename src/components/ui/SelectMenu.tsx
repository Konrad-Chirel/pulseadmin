'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectMenuProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  align?: 'left' | 'right';
  openUp?: boolean;
}

export function SelectMenu({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = 'Sélectionner…',
  className = '',
  buttonClassName = '',
  align = 'left',
  openUp = false,
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full h-10 px-3 rounded-control bg-surface-subtle border border-border-hairline text-[13px] font-semibold text-ink hover:bg-surface hover:border-border-hover focus:bg-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors inline-flex items-center justify-between gap-2 text-left ${buttonClassName}`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-ink-muted shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-primary' : ''
          }`}
          strokeWidth={1.8}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute z-[80] min-w-full w-max max-w-[260px] max-h-56 overflow-y-auto overscroll-contain bg-surface border border-border-hairline rounded-[10px] shadow-elevated py-1 ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${openUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-[13px] text-left flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-primary-wash/70 text-on-primary-wash font-semibold'
                      : 'text-ink hover:bg-surface-subtle font-medium'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={2.2} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
