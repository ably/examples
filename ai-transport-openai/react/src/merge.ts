// Merge the Responses API's events into the entries the page shows. The agent
// publishes OpenAI's own stream events, so each client builds the response's
// text from its `response.output_text.delta` events.
import type { OpenAIEvent } from '@ably/ai-transport/openai';
import type { ResponseInputItem } from 'openai/resources/responses/responses';

export interface Entry {
  id: string;
  role: 'user' | 'assistant' | 'notice';
  text: string;
}

// The events that end a response.
const ENDS = new Set(['response.completed', 'response.incomplete', 'response.failed', 'error']);

export const endsResponse = (event: OpenAIEvent): boolean => ENDS.has(event.type);

// The user and assistant messages among the items, for the stored items when the
// page loads and for the items of each `input` event.
export function toEntries(items: ResponseInputItem[]): Entry[] {
  return items.flatMap((item): Entry[] => {
    if (!('role' in item) || (item.role !== 'user' && item.role !== 'assistant')) {
      return [];
    }
    const text =
      typeof item.content === 'string'
        ? item.content
        : item.content.map((part) => ('text' in part ? part.text : '')).join('');
    const id = 'id' in item && item.id ? item.id : crypto.randomUUID();
    return [{ id, role: item.role, text }];
  });
}

export function mergeEvent(entries: Entry[], event: OpenAIEvent): Entry[] {
  switch (event.type) {
    case 'input':
      return [...entries, ...toEntries(event.items)];
    case 'response.output_text.delta': {
      // Each delta appends to the entry for its output item. A page that joins
      // during a response receives the text so far as one delta.
      const { item_id: id, delta } = event;
      if (!entries.some((entry) => entry.id === id)) {
        return [...entries, { id, role: 'assistant', text: delta }];
      }
      return entries.map((entry) => (entry.id === id ? { ...entry, text: entry.text + delta } : entry));
    }
    case 'error':
      return [...entries, { id: crypto.randomUUID(), role: 'notice', text: event.message }];
    default:
      return entries;
  }
}
