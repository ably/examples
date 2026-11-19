// Merge AG-UI events into the entries the page shows. The agent publishes
// AG-UI's own events, so each client builds an assistant message's text from
// its TEXT_MESSAGE_CONTENT events.
import { EventType, type Message } from '@ag-ui/core';
import type { AGUIEvent } from '@ably/ai-transport/ag-ui';

export interface Entry {
  id: string;
  role: 'user' | 'assistant' | 'notice';
  text: string;
}

export const endsRun = (event: AGUIEvent): boolean =>
  event.type === EventType.RUN_FINISHED || event.type === EventType.RUN_ERROR;

// The user and assistant messages, for the stored messages when the page loads
// and for the messages of each run's input.
export function toEntries(messages: Message[]): Entry[] {
  return messages.flatMap((message): Entry[] => {
    if (message.role === 'user') {
      const text =
        typeof message.content === 'string'
          ? message.content
          : message.content.map((part) => (part.type === 'text' ? part.text : '')).join('');
      return [{ id: message.id, role: 'user', text }];
    }
    if (message.role === 'assistant') {
      return [{ id: message.id, role: 'assistant', text: message.content ?? '' }];
    }
    return [];
  });
}

export function mergeEvent(entries: Entry[], event: AGUIEvent): Entry[] {
  switch (event.type) {
    case 'run-input':
      return [...entries, ...toEntries(event.input.messages)];
    case EventType.TEXT_MESSAGE_CONTENT: {
      // Each delta appends to the entry for its message. A page that joins
      // during a run receives the text so far as one delta.
      const { messageId: id, delta } = event;
      if (!entries.some((entry) => entry.id === id)) {
        return [...entries, { id, role: 'assistant', text: delta }];
      }
      return entries.map((entry) => (entry.id === id ? { ...entry, text: entry.text + delta } : entry));
    }
    case EventType.RUN_FINISHED:
      if (event.outcome?.type !== 'cancelled') {
        return entries;
      }
      return [...entries, { id: crypto.randomUUID(), role: 'notice', text: 'The run was stopped.' }];
    case EventType.RUN_ERROR:
      return [...entries, { id: crypto.randomUUID(), role: 'notice', text: event.message }];
    default:
      return entries;
  }
}
