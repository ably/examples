// A stand-in for your database. It is held in memory, so it survives the
// example's Refresh button but not a reload of the page.
import type { ResponseInputItem } from 'openai/resources/responses/responses';

export interface Conversation {
  // The conversation's items, which the agent passes to the next response as history.
  items: ResponseInputItem[];
  // The serial of the last channel message the stored items include. A
  // client rewinds the channel from it, and receives every message after it.
  serial?: string;
}

const conversations = new Map<string, Conversation>();

export const loadConversation = (channelName: string): Conversation => conversations.get(channelName) ?? { items: [] };

// Add items, and only ever move the serial forward. Serials sort as strings, so
// a response that ends after a newer message keeps the newer serial.
export const saveItems = (channelName: string, items: ResponseInputItem[], serial: string | undefined) => {
  const stored = loadConversation(channelName);
  const newer =
    serial === undefined || (stored.serial !== undefined && stored.serial > serial) ? stored.serial : serial;
  conversations.set(channelName, { items: [...stored.items, ...items], serial: newer });
};
