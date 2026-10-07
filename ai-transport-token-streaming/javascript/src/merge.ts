// Merge the Vercel AI SDK chunks a client receives into the messages it renders,
// with the AI SDK's own `readUIMessageStream`. Each response gets its own
// stream, keyed by the `requestId` header, from its `start` chunk until its
// `finish`, or the `abort` the agent sends when it is cancelled.
import { readUIMessageStream, type UIMessage, type UIMessageChunk } from 'ai';

export const createMerge = (onMessage: (message: UIMessage) => void) => {
  const responses = new Map<string, ReadableStreamDefaultController<UIMessageChunk>>();

  return (chunk: UIMessageChunk, requestId: string) => {
    if (chunk.type === 'start') {
      // Reserve the response's place in the list before the first text arrives.
      if (chunk.messageId) onMessage({ id: chunk.messageId, role: 'assistant', parts: [] });
      const stream = new ReadableStream<UIMessageChunk>({ start: (controller) => responses.set(requestId, controller) });
      void (async () => {
        for await (const message of readUIMessageStream({ stream })) onMessage(message);
      })();
    }
    responses.get(requestId)?.enqueue(chunk);
    if (chunk.type === 'finish' || chunk.type === 'abort') {
      responses.get(requestId)?.close();
      responses.delete(requestId);
    }
  };
};
