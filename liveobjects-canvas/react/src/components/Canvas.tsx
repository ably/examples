import { useEffect, useRef, useState } from 'react';
import Konva from 'konva';
import { Layer, Rect, Shape as KonvaShape, Stage, Transformer } from 'react-konva';
import { useOptimisticRects } from '../hooks/useOptimisticRects';
import { CANVAS, type Rect as Box, type Rects, type Shape, type ShapeType } from '../types';

const SELECTION_COLOR = '#2563eb';
const MIN_SHAPE_SIZE_PX = 12;

type Point = { x: number; y: number };

type CanvasProps = {
  shapes: Shape[];
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
  onUpdateRects: (rects: Rects) => Promise<void>;
};

const isAdditive = (event: MouseEvent) => event.shiftKey || event.metaKey || event.ctrlKey;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const rectsOf = (nodes: Konva.Node[]): Rects =>
  Object.fromEntries(
    nodes.map((node) => [node.id(), { x: node.x(), y: node.y(), width: node.width(), height: node.height() }]),
  );

// Konva's own rectangle and ellipse are positioned differently from each other.
// Drawing every type as a custom shape gives them all the same x, y, width and
// height, which is how a shape is stored on the channel.
const draw = (type: ShapeType) => (context: Konva.Context, node: Konva.Shape) => {
  const [width, height] = [node.width(), node.height()];

  context.beginPath();
  if (type === 'rectangle') {
    context.rect(0, 0, width, height);
  } else if (type === 'ellipse') {
    context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  } else {
    context.moveTo(width / 2, 0);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
  }
  context.fillStrokeShape(node);
};

// Konva passes and expects positions in screen pixels here, not canvas units.
function keepOnCanvas(this: Konva.Node, position: Point): Point {
  const stage = this.getStage();
  if (!stage) {
    return position;
  }

  return {
    x: clamp(position.x, stage.x(), stage.x() + (CANVAS.width - this.width()) * stage.scaleX()),
    y: clamp(position.y, stage.y(), stage.y() + (CANVAS.height - this.height()) * stage.scaleY()),
  };
}

export function Canvas({ shapes, selectedIds, onSelect, onUpdateRects }: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const marqueeOrigin = useRef<{ start: Point; keep: string[] } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [marquee, setMarquee] = useState<Box | null>(null);
  const dragged = useOptimisticRects(onUpdateRects);

  const scale = Math.min(size.width / CANVAS.width, size.height / CANVAS.height);
  const visibleShapes = shapes.map((shape) => ({ ...shape, ...dragged.rects[shape.id] }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // The transformer draws the selection box and its resize handles around the
  // nodes it is given, and moves them together when one of them is dragged.
  useEffect(() => {
    const nodes = layerRef.current?.find('.shape').filter((node) => selectedIds.includes(node.id()));
    transformerRef.current?.nodes(nodes ?? []);
  }, [selectedIds, shapes]);

  const selectedNodes = () => transformerRef.current?.nodes() ?? [];

  const onShapePointerDown = (event: Konva.KonvaEventObject<PointerEvent>, id: string) => {
    if (isAdditive(event.evt)) {
      onSelect(selectedIds.includes(id) ? selectedIds.filter((selectedId) => selectedId !== id) : [...selectedIds, id]);
    } else if (!selectedIds.includes(id)) {
      onSelect([id]);
    }
  };

  const onDragMove = ({ target }: Konva.KonvaEventObject<DragEvent>) => {
    dragged.update(rectsOf(selectedNodes().includes(target) ? selectedNodes() : [target]));
  };

  // The transformer resizes a node by scaling it. Folding the scale into the
  // width and height keeps a shape's size in the properties that are synced.
  const onTransform = ({ target }: Konva.KonvaEventObject<Event>) => {
    target.setAttrs({
      width: target.width() * target.scaleX(),
      height: target.height() * target.scaleY(),
      scaleX: 1,
      scaleY: 1,
    });
    dragged.update(rectsOf(selectedNodes()));
  };

  const onStagePointerDown = (event: Konva.KonvaEventObject<PointerEvent>) => {
    const stage = event.target.getStage();
    const start = stage?.getRelativePointerPosition();
    if (!start || (event.target !== stage && !event.target.hasName('artboard'))) {
      return;
    }

    // Capturing the pointer keeps the marquee going if the pointer leaves the canvas.
    (event.evt.target as Element).setPointerCapture(event.evt.pointerId);
    marqueeOrigin.current = { start, keep: isAdditive(event.evt) ? selectedIds : [] };
    onSelect(marqueeOrigin.current.keep);
  };

  const endMarquee = () => {
    marqueeOrigin.current = null;
    setMarquee(null);
  };

  const onStagePointerMove = (event: Konva.KonvaEventObject<PointerEvent>) => {
    const end = event.target.getStage()?.getRelativePointerPosition();
    if (!marqueeOrigin.current || !end) {
      return;
    }
    // The pointer was released somewhere that didn't report it, such as outside the page.
    if (event.evt.buttons === 0) {
      endMarquee();
      return;
    }

    const { start, keep } = marqueeOrigin.current;
    const area = {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(start.x - end.x),
      height: Math.abs(start.y - end.y),
    };
    const inside = visibleShapes.filter((shape) => Konva.Util.haveIntersection(area, shape)).map((shape) => shape.id);

    setMarquee(area);
    onSelect([...new Set([...keep, ...inside])]);
  };

  return (
    <div ref={containerRef} className="absolute inset-0 touch-none">
      {scale > 0 && (
        <Stage
          width={size.width}
          height={size.height}
          x={(size.width - CANVAS.width * scale) / 2}
          y={(size.height - CANVAS.height * scale) / 2}
          scaleX={scale}
          scaleY={scale}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={endMarquee}
        >
          <Layer ref={layerRef}>
            <Rect name="artboard" width={CANVAS.width} height={CANVAS.height} fill="white" />
            {visibleShapes.map((shape) => (
              <KonvaShape
                key={shape.id}
                id={shape.id}
                name="shape"
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                fill={shape.color}
                sceneFunc={draw(shape.type)}
                draggable
                dragBoundFunc={keepOnCanvas}
                onDragMove={onDragMove}
                onDragEnd={dragged.commit}
                onPointerDown={(event) => onShapePointerDown(event, shape.id)}
              />
            ))}
            <Transformer
              ref={transformerRef}
              rotateEnabled={false}
              flipEnabled={false}
              keepRatio={false}
              anchorSize={8}
              anchorStroke={SELECTION_COLOR}
              borderStroke={SELECTION_COLOR}
              boundBoxFunc={(oldBox, newBox) =>
                Math.min(newBox.width, newBox.height) < MIN_SHAPE_SIZE_PX ? oldBox : newBox
              }
              onTransform={onTransform}
              onTransformEnd={dragged.commit}
            />
            {marquee && (
              <Rect
                {...marquee}
                fill="rgba(37, 99, 235, 0.08)"
                stroke={SELECTION_COLOR}
                strokeWidth={1}
                strokeScaleEnabled={false}
                dash={[4, 3]}
                listening={false}
              />
            )}
          </Layer>
        </Stage>
      )}
    </div>
  );
}
