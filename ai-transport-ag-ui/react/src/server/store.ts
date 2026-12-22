// A stand-in for your database. It is held in memory, so it survives the
// example's Reload button, which remounts the page, but not a real reload.
import type { Message } from '@ag-ui/core';

export interface Thread {
  messages: Message[];
  // The serial of the channel message that ended the last stored run. A tab that
  // loads the thread reads the channel's messages after it, such as the run in
  // progress.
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
