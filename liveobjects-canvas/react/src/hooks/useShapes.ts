import { useCallback, useMemo } from 'react';
import { LiveMap } from '@ably/pubsub-device/liveobjects';
import { useObject } from '@ably/pubsub-device/liveobjects/react';
import { nanoid } from 'nanoid';
import { CANVAS, type CanvasObject, type Rects, type Shape, type ShapeType } from '../types';

const NEW_SHAPE = { width: 120, height: 90 };

// How far from the centre of the canvas a new shape can land, so that shapes
// added one after another don't hide each other.
const SCATTER = 80;

const scatter = () => Math.round((Math.random() - 0.5) * 2 * SCATTER);

const logError = (error: unknown) => console.error('Failed to update the canvas', error);

export function useShapes() {
  // `value` is a plain snapshot of the channel object that updates whenever any
  // client changes it. `object` is the PathObject used to write to it.
  const { value, object: canvas, error } = useObject<CanvasObject>();

  const shapes = useMemo<Shape[]>(
    () =>
      Object.entries(value ?? {})
        .map(([id, shape]) => ({ id, ...shape }))
        .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)),
    [value],
  );

  const addShape = useCallback(
    (type: ShapeType, color: string) => {
      const id = nanoid();
      const shape = LiveMap.create({
        type,
        color,
        x: (CANVAS.width - NEW_SHAPE.width) / 2 + scatter(),
        y: (CANVAS.height - NEW_SHAPE.height) / 2 + scatter(),
        ...NEW_SHAPE,
        createdAt: Date.now(),
      });

      canvas?.set(id, shape).catch(logError);

      return id;
    },
    [canvas],
  );

  // A batch publishes all of its operations in one message that Ably applies
  // atomically. Other clients never see a shape with its new x but old y, or
  // see only some of the selected shapes move.
  const updateRects = useCallback(
    async (rects: Rects) => {
      await canvas
        ?.batch((ctx) => {
          for (const [id, rect] of Object.entries(rects)) {
            const shape = ctx.get(id);

            shape?.set('x', Math.round(rect.x));
            shape?.set('y', Math.round(rect.y));
            shape?.set('width', Math.round(rect.width));
            shape?.set('height', Math.round(rect.height));
          }
        })
        .catch(logError);
    },
    [canvas],
  );

  const recolorShapes = useCallback(
    (ids: string[], color: string) => {
      canvas?.batch((ctx) => ids.forEach((id) => ctx.get(id)?.set('color', color))).catch(logError);
    },
    [canvas],
  );

  const removeShapes = useCallback(
    (ids: string[]) => {
      canvas?.batch((ctx) => ids.forEach((id) => ctx.remove(id))).catch(logError);
    },
    [canvas],
  );

  return { shapes, ready: canvas !== undefined, error, addShape, updateRects, recolorShapes, removeShapes };
}
