import { COLORS, type ShapeType } from './types';

type ToolbarOptions = {
  onAddShape: (type: ShapeType) => void;
  onColorChange: (color: string) => void;
  onDelete: () => void;
};

const element = <T extends HTMLElement>(selector: string) => {
  const found = document.querySelector<T>(selector);
  if (!found) {
    throw new Error(`Missing element ${selector}`);
  }
  return found;
};

export function createToolbar({ onAddShape, onColorChange, onDelete }: ToolbarOptions) {
  const shapeButtons = [...document.querySelectorAll<HTMLButtonElement>('button[data-shape]')];
  const deleteButton = element<HTMLButtonElement>('#delete');
  const colorButton = element<HTMLButtonElement>('#color-button');
  const swatch = element('#color-swatch');
  const palette = element('#palette');

  const togglePalette = (open: boolean) => {
    palette.classList.toggle('hidden', !open);
    palette.classList.toggle('grid', open);
    colorButton.setAttribute('aria-expanded', String(open));
  };

  const options = COLORS.map((color) => {
    const option = document.createElement('button');

    option.type = 'button';
    option.className = 'h-6 w-6 rounded-full ring-offset-1';
    option.style.backgroundColor = color;
    option.setAttribute('aria-label', `Use color ${color}`);
    option.addEventListener('click', () => {
      onColorChange(color);
      togglePalette(false);
    });
    palette.append(option);

    return { color, option };
  });

  shapeButtons.forEach((button) => {
    button.addEventListener('click', () => onAddShape(button.dataset.shape as ShapeType));
  });
  deleteButton.addEventListener('click', onDelete);
  colorButton.addEventListener('click', () => togglePalette(palette.classList.contains('hidden')));
  window.addEventListener('pointerdown', (event) => {
    if (!element('#color').contains(event.target as Node)) {
      togglePalette(false);
    }
  });

  return {
    enable: () => shapeButtons.forEach((button) => (button.disabled = false)),
    setCanDelete: (canDelete: boolean) => (deleteButton.disabled = !canDelete),
    setColor: (color: string) => {
      swatch.style.backgroundColor = color;
      options.forEach(({ color: optionColor, option }) => {
        const selected = optionColor === color;

        option.setAttribute('aria-pressed', String(selected));
        option.classList.toggle('ring-2', selected);
        option.classList.toggle('ring-slate-900', selected);
        option.classList.toggle('ring-1', !selected);
        option.classList.toggle('ring-black/10', !selected);
      });
    },
  };
}
