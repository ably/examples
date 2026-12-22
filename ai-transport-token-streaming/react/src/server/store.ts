// A stand-in for your database. It is held in memory, so it survives the
// example's Refresh button but not a reload of the page.
import type { UIMessage } from 'ai';

export interface Conversation {
  messages: UIMessage[];
  // The serial of the last channel message the stored messages include. A
  // client rewinds the channel from it, and receives every message after it.
  serial?: string;
}

const conversations = new Map<string, Conversation>();

export const loadConversation = (channelName: string): Conversation =>
  conversations.get(channelName) ?? { messages: [] };

// Add or replace a message, and only ever move the serial forward. Serials sort
// as strings, so a response that ends after a newer message keeps the newer serial.
export const saveMessage = (channelName: string, message: UIMessage, serial: string | undefined) => {
  const stored = loadConversation(channelName);
  const messages = stored.messages.some((m) => m.id === message.id)
    ? stored.messages.map((m) => (m.id === message.id ? message : m))
    : [...stored.messages, message];
  const newer =
    serial === undefined || (stored.serial !== undefined && stored.serial > serial) ? stored.serial : serial;
  conversations.set(channelName, { messages, serial: newer });
};
