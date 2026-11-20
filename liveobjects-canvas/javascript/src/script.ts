import { createClient } from '@ably/pubsub-device';
import { LiveObjects } from '@ably/pubsub-device/liveobjects';
import { nanoid } from 'nanoid';
import { createCanvasView } from './canvas';
import { config } from './config';
import { addShape, readShapes, recolorShapes, removeShapes, updateRects } from './shapes';
import { createToolbar } from './toolbar';
import { COLORS, type CanvasObject, type Shape } from './types';
import './styles.css';

const pubsubDeviceClient = createClient({
  key: config.ABLY_KEY,
  clientId: nanoid(),
  plugins: { LiveObjects },
});

const channelName = config.CHANNEL_NAME || 'objects-canvas';

// Reading and writing LiveObjects each need their own channel mode.
const channel = pubsubDeviceClient.channels.get(channelName, { modes: ['object_subscribe', 'object_publish'] });

const status = document.getElementById('status') as HTMLParagraphElement;

async function main() {
  // The PathObject for the channel object: every shape is read from and written through it.
  const canvas = await channel.object.get<CanvasObject>();

  let shapes: Shape[] = [];
  let selectedIds: string[] = [];
  let selectedColor: string | undefined;
  let color = COLORS[Math.floor(Math.random() * COLORS.length)];

  const toolbar = createToolbar({
    onAddShape: (type) => view.select([addShape(canvas, type, color)]),
    onColorChange: (next) => {
      color = next;
      toolbar.setColor(color);
      if (selectedIds.length > 0) {
        recolorShapes(canvas, selectedIds, color);
      }
    },
    onDelete: () => deleteSelected(),
  });

  const view = createCanvasView({
    container: document.getElementById('canvas') as HTMLDivElement,
    onUpdateRects: (rects) => updateRects(canvas, rects),
    onSelectionChange: (ids) => {
      selectedIds = ids;
      toolbar.setCanDelete(ids.length > 0);

      // The color tool follows the shape selected last, including when another
      // client recolors it, and keeps that color once the selection is cleared.
      const lastSelectedColor = shapes.find((shape) => shape.id === ids[ids.length - 1])?.color;
      if (lastSelectedColor && lastSelectedColor !== selectedColor) {
        color = lastSelectedColor;
        toolbar.setColor(color);
      }
      selectedColor = lastSelectedColor;
    },
  });

  const deleteSelected = () => {
    if (selectedIds.length > 0) {
      removeShapes(canvas, selectedIds);
      view.select([]);
    }
  };

  const render = () => {
    shapes = readShapes(canvas);
    view.render(shapes);
    status.textContent = shapes.length === 0 ? 'Add a shape from the toolbar' : '';
  };

  // Called whenever any client changes the channel object or a shape within it.
  canvas.subscribe(render);
  render();

  toolbar.setColor(color);
  toolbar.enable();

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      deleteSelected();
    } else if (event.key === 'Escape') {
      view.select([]);
    }
  });
}

main().catch((error) => {
  status.textContent = error.message;
});
