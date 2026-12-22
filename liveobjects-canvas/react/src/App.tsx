import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@ably/pubsub-device';
import { LiveObjects } from '@ably/pubsub-device/liveobjects';
import { ChannelProvider, PubSubClientProvider } from '@ably/pubsub-device/react';
import { nanoid } from 'nanoid';
import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { config } from './config';
import { useShapes } from './hooks/useShapes';
import { COLORS, type ShapeType } from './types';
import './styles/styles.css';

const pubsubDeviceClient = createClient({
  key: config.ABLY_KEY,
  clientId: nanoid(),
  plugins: { LiveObjects },
});

const channelName = config.CHANNEL_NAME || 'objects-canvas';

// Reading and writing LiveObjects each need their own channel mode.
const channelOptions = { modes: ['object_subscribe' as const, 'object_publish' as const] };

const randomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

function CollaborativeCanvas() {
  const { shapes, ready, error, addShape, updateRects, recolorShapes, removeShapes } = useShapes();
  const [color, setColor] = useState(randomColor);
  const [selection, setSelection] = useState<string[]>([]);

  // Selection is local to each client, so it can hold a shape that another
  // client has since deleted, or one this client added that isn't applied yet.
  const selectedIds = useMemo(
    () => selection.filter((id) => shapes.some((shape) => shape.id === id)),
    [selection, shapes],
  );

  // The color tool follows the shape selected last, including when another
  // client recolors it, and keeps that color once the selection is cleared.
  const selectedColor = shapes.find((shape) => shape.id === selectedIds[selectedIds.length - 1])?.color;
  useEffect(() => {
    if (selectedColor) {
      setColor(selectedColor);
    }
  }, [selectedColor]);

  const handleAddShape = (type: ShapeType) => setSelection([addShape(type, color)]);

  const handleColorChange = (next: string) => {
    setColor(next);
    if (selectedIds.length > 0) {
      recolorShapes(selectedIds, next);
    }
  };

  const deleteSelected = useCallback(() => {
    if (selectedIds.length > 0) {
      removeShapes(selectedIds);
      setSelection([]);
    }
  }, [selectedIds, removeShapes]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Delete' || event.key === 'Backspace') {
        deleteSelected();
      } else if (event.key === 'Escape') {
        setSelection([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteSelected]);

  let status = null;
  if (error) {
    status = error.message;
  } else if (!ready) {
    status = 'Connecting…';
  } else if (shapes.length === 0) {
    status = 'Add a shape from the toolbar';
  }

  return (
    <div className="flex h-dvh w-full bg-slate-100 font-sans portrait:flex-col">
      <Toolbar
        color={color}
        disabled={!ready}
        canDelete={selectedIds.length > 0}
        onAddShape={handleAddShape}
        onColorChange={handleColorChange}
        onDelete={deleteSelected}
      />
      <div className="relative min-h-0 min-w-0 flex-1">
        <Canvas shapes={shapes} selectedIds={selectedIds} onSelect={setSelection} onUpdateRects={updateRects} />
        {status && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-500">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <PubSubClientProvider client={pubsubDeviceClient}>
      <ChannelProvider channelName={channelName} options={channelOptions}>
        <CollaborativeCanvas />
      </ChannelProvider>
    </PubSubClientProvider>
  );
}
