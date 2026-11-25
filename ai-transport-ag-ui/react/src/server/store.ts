// A stand-in for your database. It is held in memory, so it survives the
// example's Refresh button but not a reload of the page.
import type { Message } from '@ag-ui/core';

export interface Thread {
  messages: Message[];
  // The serial of the last channel message the stored messages include. A
  // client rewinds the channel from it, and receives every message after it.
  serial?: string;
}

const threads = new Map<string, Thread>();

export const loadConversation = (channelName: string): Thread => threads.get(channelName) ?? { messages: [] };

// Add messages, and only ever move the serial forward. Serials sort as strings,
// so a run that ends after a newer message keeps the newer serial.
export const saveMessages = (channelName: string, messages: Message[], serial: string | undefined) => {
  const stored = loadConversation(channelName);
  const newer =
    serial === undefined || (stored.serial !== undefined && stored.serial > serial) ? stored.serial : serial;
  threads.set(channelName, { messages: [...stored.messages, ...messages], serial: newer });
};
