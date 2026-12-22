// A stand-in for your database. It is held in memory, so it survives the
// example's Refresh button but not a reload of the page.
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages';

export interface Conversation {
  // The conversation's messages, which the agent passes to the next reply as history.
  messages: MessageParam[];
  // The serial of the last channel message the stored messages include. A
  // client rewinds the channel from it, and receives every message after it.
  serial?: string;
}

const conversations = new Map<string, Conversation>();

export const loadConversation = (channelName: string): Conversation =>
  conversations.get(channelName) ?? { messages: [] };

// Add messages, and only ever move the serial forward. Serials sort as strings,
// so a reply that ends after a newer message keeps the newer serial.
export const saveMessages = (channelName: string, messages: MessageParam[], serial: string | undefined) => {
  const stored = loadConversation(channelName);
  const newer =
    serial === undefined || (stored.serial !== undefined && stored.serial > serial) ? stored.serial : serial;
  conversations.set(channelName, { messages: [...stored.messages, ...messages], serial: newer });
};
