import Konva from 'konva';
import { CANVAS, type Rects, type Shape, type ShapeType } from './types';

const SELECTION_COLOR = '#2563eb';
const MIN_SHAPE_SIZE_PX = 12;

// Publishing on every pointer event would send far more messages than other
// clients need to draw a smooth drag.
const PUBLISH_INTERVAL_MS = 50;

type Point = { x: number; y: number };

type CanvasViewOptions = {
  container: HTMLDivElement;
  onSelectionChange: (ids: string[]) => void;
  onUpdateRects: (rects: Rects) => Promise<void>;
};

const isAdditive = (event: MouseEvent) => event.shiftKey || event.metaKey || event.ctrlKey;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const rectOf = (node: Konva.Node) => ({ x: node.x(), y: node.y(), width: node.width(), height: node.height() });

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

export function createCanvasView({ container, onSelectionChange, onUpdateRects }: CanvasViewOptions) {
  const stage = new Konva.Stage({ container });
  const layer = new Konva.Layer();
  const shapeLayer = new Konva.Group();
  // The transformer draws the selection box and its resize handles around the
  // nodes it is given, and moves them together when one of them is dragged.
  const transformer = new Konva.Transformer({
    rotateEnabled: false,
    flipEnabled: false,
    keepRatio: false,
    anchorSize: 8,
    anchorStroke: SELECTION_COLOR,
    borderStroke: SELECTION_COLOR,
    boundBoxFunc: (oldBox, newBox) => (Math.min(newBox.width, newBox.height) < MIN_SHAPE_SIZE_PX ? oldBox : newBox),
  });
  const marquee = new Konva.Rect({
    visible: false,
    fill: 'rgba(37, 99, 235, 0.08)',
    stroke: SELECTION_COLOR,
    strokeWidth: 1,
    strokeScaleEnabled: false,
    dash: [4, 3],
    listening: false,
  });

  layer.add(
    new Konva.Rect({ name: 'artboard', width: CANVAS.width, height: CANVAS.height, fill: 'white' }),
    shapeLayer,
    transformer,
    marquee,
  );
  stage.add(layer);

  const nodes = () => shapeLayer.find<Konva.Shape>('.shape');

  let shapes: Shape[] = [];
  let selection: string[] = [];
  let marqueeOrigin: { start: Point; keep: string[] } | null = null;

  // Selection is local to each client, so it can hold a shape that another
  // client has since deleted, or one this client added that isn't applied yet.
  const select = (ids: string[]) => {
    selection = ids;
    transformer.nodes(nodes().filter((node) => ids.includes(node.id())));
    onSelectionChange(ids.filter((id) => transformer.nodes().some((node) => node.id() === id)));
  };

  // LiveObjects applies an operation once Ably acknowledges it. A shape being
  // dragged here is held at its local position until then, so that it follows
  // the pointer without waiting on the network and doesn't jump back.
  const held = new Set<string>();
  let dragging = false;
  let unpublished: Rects | null = null;
  let lastPublish: Promise<void> = Promise.resolve();
  let timer: number | undefined;

  const render = (next: Shape[] = shapes) => {
    shapes = next;
    const stale = new Map(nodes().map((node) => [node.id(), node]));

    shapes.forEach(({ id, type, color, x, y, width, height }, index) => {
      let node = stale.get(id);
      if (!node) {
        node = new Konva.Shape({
          id,
          name: 'shape',
          sceneFunc: draw(type),
          draggable: true,
          dragBoundFunc: keepOnCanvas,
        });
        shapeLayer.add(node);
      }

      stale.delete(id);
      node.zIndex(index);
      node.fill(color);
      if (!held.has(id)) {
        node.setAttrs({ x, y, width, height });
      }
    });
    // Whatever is left belongs to shapes that have been deleted.
    stale.forEach((node) => node.destroy());

    select(selection);
  };

  const flush = () => {
    window.clearTimeout(timer);
    timer = undefined;

    if (unpublished) {
      lastPublish = onUpdateRects(unpublished);
      unpublished = null;
    }

    return lastPublish;
  };

  const update = (nodes: Konva.Node[]) => {
    dragging = true;
    nodes.forEach((node) => held.add(node.id()));
    unpublished = Object.fromEntries(nodes.map((node) => [node.id(), rectOf(node)]));
    timer ??= window.setTimeout(flush, PUBLISH_INTERVAL_MS);
  };

  const commit = () => {
    dragging = false;
    const published = flush();

    published.then(() => {
      if (!dragging && lastPublish === published) {
        held.clear();
        render();
      }
    });
  };

  shapeLayer.on('pointerdown', ({ target, evt }) => {
    const id = target.id();

    if (isAdditive(evt)) {
      select(selection.includes(id) ? selection.filter((selectedId) => selectedId !== id) : [...selection, id]);
    } else if (!selection.includes(id)) {
      select([id]);
    }
  });

  shapeLayer.on('dragmove', ({ target }) => {
    update(transformer.nodes().includes(target) ? transformer.nodes() : [target]);
  });
  shapeLayer.on('dragend', commit);

  // The transformer resizes a node by scaling it. Folding the scale into the
  // width and height keeps a shape's size in the properties that are synced.
  transformer.on('transform', ({ target }) => {
    target.setAttrs({
      width: target.width() * target.scaleX(),
      height: target.height() * target.scaleY(),
      scaleX: 1,
      scaleY: 1,
    });
    update(transformer.nodes());
  });
  transformer.on('transformend', commit);

  const endMarquee = () => {
    marqueeOrigin = null;
    marquee.visible(false);
  };

  stage.on('pointerdown', ({ target, evt }) => {
    const start = stage.getRelativePointerPosition();
    if (!start || (target !== stage && !target.hasName('artboard'))) {
      return;
    }

    // Capturing the pointer keeps the marquee going if the pointer leaves the canvas.
    (evt.target as Element).setPointerCapture(evt.pointerId);
    marqueeOrigin = { start, keep: isAdditive(evt) ? selection : [] };
    select(marqueeOrigin.keep);
  });

  stage.on('pointermove', ({ evt }) => {
    const end = stage.getRelativePointerPosition();
    if (!marqueeOrigin || !end) {
      return;
    }
    // The pointer was released somewhere that didn't report it, such as outside the page.
    if (evt.buttons === 0) {
      endMarquee();
      return;
    }

    const { start, keep } = marqueeOrigin;
    const area = {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(start.x - end.x),
      height: Math.abs(start.y - end.y),
    };
    const inside = nodes().filter((node) => Konva.Util.haveIntersection(area, rectOf(node)));

    marquee.setAttrs({ ...area, visible: true });
    select([...new Set([...keep, ...inside.map((node) => node.id())])]);
  });

  stage.on('pointerup', endMarquee);

  // Shapes are positioned in canvas units, and the stage is scaled to fit the
  // container, so a shape sits in the same place whatever the screen size.
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const scale = Math.min(width / CANVAS.width, height / CANVAS.height);

    stage.setAttrs({
      width,
      height,
      x: (width - CANVAS.width * scale) / 2,
      y: (height - CANVAS.height * scale) / 2,
      scaleX: scale,
      scaleY: scale,
    });
  }).observe(container);

  return { render, select };
}
