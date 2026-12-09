import { type JSX, useEffect, useRef, useState } from 'react';
import { COLORS, SHAPE_TYPES, type ShapeType } from '../types';

const BUTTON =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent';

const DIVIDER =
  'shrink-0 bg-slate-200 landscape:my-1 landscape:h-px landscape:w-6 portrait:mx-1 portrait:h-6 portrait:w-px';

const ICONS: Record<ShapeType, JSX.Element> = {
  rectangle: <rect x="2" y="3" width="16" height="14" />,
  ellipse: <ellipse cx="10" cy="10" rx="8" ry="7" />,
  triangle: <polygon points="10,3 18,17 2,17" />,
};

type ToolbarProps = {
  color: string;
  disabled: boolean;
  canDelete: boolean;
  onAddShape: (type: ShapeType) => void;
  onColorChange: (color: string) => void;
  onDelete: () => void;
};

export function Toolbar({ color, disabled, canDelete, onAddShape, onColorChange, onDelete }: ToolbarProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!paletteOpen) {
      return;
    }

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!paletteRef.current?.contains(event.target as Node)) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('pointerdown', closeOnOutsidePress);

    return () => window.removeEventListener('pointerdown', closeOnOutsidePress);
  }, [paletteOpen]);

  return (
    <div className="z-10 flex items-center gap-1 border-slate-200 bg-white p-1.5 landscape:flex-col landscape:border-r portrait:border-b">
      {SHAPE_TYPES.map((type) => (
        <button
          key={type}
          type="button"
          className={BUTTON}
          disabled={disabled}
          title={`Add ${type}`}
          aria-label={`Add ${type}`}
          onClick={() => onAddShape(type)}
        >
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor">
            {ICONS[type]}
          </svg>
        </button>
      ))}

      <div className={DIVIDER} />

      <div ref={paletteRef} className="relative">
        <button
          type="button"
          className={BUTTON}
          title="Color"
          aria-label="Color"
          aria-expanded={paletteOpen}
          onClick={() => setPaletteOpen((open) => !open)}
        >
          <span className="h-5 w-5 rounded-full ring-1 ring-black/10" style={{ backgroundColor: color }} />
        </button>
        {paletteOpen && (
          <div className="absolute grid w-max grid-cols-4 gap-1.5 rounded-lg border border-slate-200 bg-white p-2 shadow-lg landscape:left-full landscape:top-0 landscape:ml-2 portrait:left-0 portrait:top-full portrait:mt-2">
            {COLORS.map((option) => (
              <button
                key={option}
                type="button"
                className={`h-6 w-6 rounded-full ring-offset-1 ${option === color ? 'ring-2 ring-slate-900' : 'ring-1 ring-black/10'}`}
                style={{ backgroundColor: option }}
                aria-label={`Use color ${option}`}
                aria-pressed={option === color}
                onClick={() => {
                  onColorChange(option);
                  setPaletteOpen(false);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div className={DIVIDER} />

      <button
        type="button"
        className={BUTTON}
        disabled={!canDelete}
        title="Delete selected shapes"
        aria-label="Delete selected shapes"
        onClick={onDelete}
      >
        <svg
          viewBox="0 0 20 20"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10h7.4l.8-10M8.5 9v4.5M11.5 9v4.5" />
        </svg>
      </button>
    </div>
  );
}
