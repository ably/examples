import { useEffect, useRef, useState } from 'react';
import type { Rects } from '../types';

// Publishing on every pointer event would send far more messages than other
// clients need to draw a smooth drag.
const PUBLISH_INTERVAL_MS = 50;

// Tracks the shapes the user is dragging. LiveObjects applies an operation once
// Ably acknowledges it, so the rects are also kept locally to follow the pointer
// without waiting on the network, and are published at a steady rate.
export function useOptimisticRects(publish: (rects: Rects) => Promise<void>) {
  const [rects, setRects] = useState<Rects>({});
  const dragging = useRef(false);
  const unpublished = useRef<Rects | null>(null);
  const lastPublish = useRef<Promise<void>>(Promise.resolve());
  const timer = useRef<number | undefined>(undefined);

  const flush = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;

    if (unpublished.current) {
      lastPublish.current = publish(unpublished.current);
      unpublished.current = null;
    }

    return lastPublish.current;
  };

  const update = (next: Rects) => {
    dragging.current = true;
    unpublished.current = next;
    setRects(next);
    timer.current ??= window.setTimeout(flush, PUBLISH_INTERVAL_MS);
  };

  const commit = () => {
    dragging.current = false;
    const published = flush();

    // Hold the local rects until the final position is applied, otherwise the
    // shapes jump back to the last acknowledged position for a moment.
    published.then(() => {
      if (!dragging.current && lastPublish.current === published) {
        setRects({});
      }
    });
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { rects, update, commit };
}
