import type { LiveMap } from '@ably/pubsub-device/liveobjects';

export type ShapeType = 'rectangle' | 'ellipse' | 'triangle';

export type Rect = { x: number; y: number; width: number; height: number };

export type Rects = Record<string, Rect>;

export type ShapeData = Rect & { type: ShapeType; color: string; createdAt: number };

export type Shape = ShapeData & { id: string };

// The channel object maps each shape id to a LiveMap that holds that shape, so
// two clients can change different properties of one shape without conflict.
export type CanvasObject = Record<string, LiveMap<ShapeData>>;

export const SHAPE_TYPES: ShapeType[] = ['rectangle', 'ellipse', 'triangle'];

export const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

// Shapes are positioned in this coordinate space, which every client scales to
// fit its own screen, so a shape sits in the same place whatever the screen size.
export const CANVAS = { width: 720, height: 480 };
