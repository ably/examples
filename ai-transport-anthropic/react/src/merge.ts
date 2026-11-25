// Merge the Messages API's events into the entries the page shows. The agent
// publishes Anthropic's own stream events, so each client builds a reply's text
// from its text deltas.
import type { AnthropicEvent } from '@ably/ai-transport/anthropic';
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages';

export interface Entry {
  id: string;
  role: 'user' | 'assistant' | 'notice';
  text: string;
  // The request a reply answers, while it streams, so its text deltas apply to it.
  requestId?: string;
}

export const endsReply = (event: AnthropicEvent): boolean => event.type === 'message_stop' || event.type === 'error';

const textOf = (content: MessageParam['content']): string =>
  typeof content === 'string' ? content : content.map((block) => (block.type === 'text' ? block.text : '')).join('');

// The user and assistant messages, for the stored messages when the page loads
// and for the messages of each `input` event.
export function toEntries(messages: MessageParam[]): Entry[] {
  return messages.flatMap((message): Entry[] => {
    const text = textOf(message.content);
    if (message.role === 'system' || text === '') {
      return [];
    }
    return [{ id: crypto.randomUUID(), role: message.role, text }];
  });
}

// Apply an update to the reply that is streaming for a request. Text deltas carry
// a block index rather than the message's id, so the request's id, from the
// message's headers, says which reply they belong to.
const updateReply = (entries: Entry[], requestId: string, update: (reply: Entry) => Entry): Entry[] =>
  entries.map((entry) => (entry.requestId === requestId ? update(entry) : entry));

export function mergeEvent(entries: Entry[], event: AnthropicEvent, requestId: string): Entry[] {
  switch (event.type) {
    case 'input':
      return [...entries, ...toEntries(event.messages)];
    case 'message_start':
      return [...entries, { id: event.message.id, role: 'assistant', text: '', requestId }];
    case 'content_block_delta': {
      // A page that joins during a reply receives the block's text so far as one delta.
      const { delta } = event;
      if (delta.type !== 'text_delta') {
        return entries;
      }
      return updateReply(entries, requestId, (reply) => ({ ...reply, text: reply.text + delta.text }));
    }
    case 'message_stop':
      return updateReply(entries, requestId, (reply) => ({ ...reply, requestId: undefined }));
    case 'error':
      // An error ends the reply that is streaming, if any, and shows its message.
      return [
        ...updateReply(entries, requestId, (reply) => ({ ...reply, requestId: undefined })),
        { id: crypto.randomUUID(), role: 'notice', text: event.error.message },
      ];
    default:
      return entries;
  }
}
