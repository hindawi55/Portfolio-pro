import React, { useEffect, useId, useRef, useState } from 'react';
import { Language } from '../../types';

export interface LuxeSelectOption {
  id: string;
  label: string;
  description?: string;
  badge?: string;
}

interface LuxeSelectDropdownProps {
  id: string;
  labelId?: string;
  currentLang: Language;
  value: string;
  options: LuxeSelectOption[];
  onChange: (nextValue: string) => void;
  placeholder?: string;
  iconClass?: string;
}

export const LuxeSelectDropdown: React.FC<LuxeSelectDropdownProps> = ({
  id,
  labelId,
  currentLang,
  value,
  options,
  onChange,
  placeholder,
  iconClass,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxId = useId();

  const selectedIndex = options.findIndex((o) => o.id === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : options[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleGlobalKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleGlobalKey);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleGlobalKey);
    };
  }, [isOpen]);

  const openMenu = () => {
    if (triggerRef.current && typeof window !== 'undefined') {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setPlacement(spaceBelow < 270 && spaceAbove > spaceBelow ? 'top' : 'bottom');
    }
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsOpen(true);
  };

  const toggleMenu = () => {
    if (isOpen) {
      setIsOpen(false);
    } else {
      openMenu();
    }
  };

  const handleSelectOption = (optId: string) => {
    onChange(optId);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!options.length) return;

    if (!isOpen) {
      if (
        event.key === 'Enter' ||
        event.key === ' ' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp'
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % options.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
        break;
      case 'Home':
        event.preventDefault();
        setHighlightedIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setHighlightedIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (options[highlightedIndex]) {
          handleSelectOption(options[highlightedIndex].id);
        }
        break;
      case 'Tab':
        setIsOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div
      ref={wrapRef}
      className={`luxe-select-wrap ${isOpen ? 'is-open' : ''}`}
      data-placement={placement}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="luxe-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-labelledby={labelId ? `${labelId} ${id}` : undefined}
        onClick={toggleMenu}
        onKeyDown={handleKeyDown}
      >
        <span className="luxe-select-value-row">
          {iconClass && <i className={`fas ${iconClass} luxe-select-lead-icon`} aria-hidden="true"></i>}
          <span className="luxe-select-label-block">
            <span className="luxe-select-primary-text">
              {selectedOption?.label || placeholder || (currentLang === 'ar' ? 'اختر...' : 'Select...')}
            </span>
            {selectedOption?.badge && (
              <span className="luxe-select-inline-badge">{selectedOption.badge}</span>
            )}
          </span>
        </span>
        <i className="fas fa-chevron-down luxe-select-chevron" aria-hidden="true"></i>
      </button>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          className="luxe-select-menu"
          aria-labelledby={labelId}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.id === selectedOption?.id;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li
                key={opt.id}
                role="option"
                aria-selected={isSelected}
                className={`luxe-select-option ${isSelected ? 'is-selected' : ''} ${
                  isHighlighted ? 'is-highlighted' : ''
                }`}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => handleSelectOption(opt.id)}
              >
                <div className="luxe-option-content">
                  <div className="luxe-option-head">
                    <span className="luxe-option-title">{opt.label}</span>
                    {opt.badge && <span className="luxe-option-badge">{opt.badge}</span>}
                  </div>
                  {opt.description && <p className="luxe-option-desc">{opt.description}</p>}
                </div>
                <span className="luxe-option-check" aria-hidden="true">
                  {isSelected && <i className="fas fa-check"></i>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
