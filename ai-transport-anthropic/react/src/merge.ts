// Merge the Messages API's events into the entries the page shows. The agent
// publishes Anthropic's own stream events, so each client builds a reply's text
// from its text deltas.
import type { AnthropicEvent } from '@ably/ai-transport/anthropic';
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages';

export interface Entry {
  id: string;
  role: 'user' | 'assistant' | 'notice';
  text: string;
  // Whether the reply is still streaming, so its text deltas apply to it.
  streaming?: boolean;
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

// Apply an update to the latest reply that is still streaming. Text deltas carry
// a block index rather than the message's id, and replies run one at a time.
const updateReply = (entries: Entry[], update: (reply: Entry) => Entry): Entry[] => {
  const reply = [...entries].reverse().find((entry) => entry.streaming);
  return reply ? entries.map((entry) => (entry === reply ? update(entry) : entry)) : entries;
};

export function mergeEvent(entries: Entry[], event: AnthropicEvent): Entry[] {
  switch (event.type) {
    case 'input':
      return [...entries, ...toEntries(event.messages)];
    case 'message_start':
      return [...entries, { id: event.message.id, role: 'assistant', text: '', streaming: true }];
    case 'content_block_delta': {
      // A page that joins during a reply receives the block's text so far as one delta.
      const { delta } = event;
      if (delta.type !== 'text_delta') {
        return entries;
      }
      return updateReply(entries, (reply) => ({ ...reply, text: reply.text + delta.text }));
    }
    case 'message_stop':
      return updateReply(entries, (reply) => ({ ...reply, streaming: false }));
    case 'error':
      // An error ends the reply that is streaming, if any, and shows its message.
      return [
        ...updateReply(entries, (reply) => ({ ...reply, streaming: false })),
        { id: crypto.randomUUID(), role: 'notice', text: event.error.message },
      ];
    default:
      return entries;
  }
}
