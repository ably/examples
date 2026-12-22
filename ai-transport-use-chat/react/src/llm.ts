// Fake LLM
// Streams a canned response as the `UIMessageChunk` events that the Vercel AI
// SDK's `toUIMessageStream()` writes for a `streamText()` call. Because the
// events are the same, the agent that pipes them (see agent.ts) is the same as a
// production integration. Only the source of the tokens is mocked.
import type { UIMessage, UIMessageChunk } from 'ai';

const RESPONSE_TEXT =
  "AI Transport gives useChat a chat transport that streams each response over an Ably channel instead of the HTTP response. The response outlives the request, so a tab that reloads during a response resumes it from the channel, and the agent can receive a cancel message on the channel wherever it runs. useChat's messages and status work as they do with the default transport.";

// Split text into small chunks to simulate model tokenization.
const tokenize = (text: string): string[] => {
  const tokens: string[] = [];
  let pos = 0;
  while (pos < text.length) {
    const size = Math.floor(Math.random() * 8) + 1;
    tokens.push(text.slice(pos, pos + size));
    pos += size;
  }
  return tokens;
};

interface MockResponseOptions {
  // Aborts the model call, as `streamText`'s `abortSignal` does.
  abortSignal: AbortSignal;
  // Receives the response once it has ended, as `toUIMessageStream`'s `onEnd` does.
  onEnd: (response: UIMessage) => void;
}

// As `toUIMessageStream` does, open the response with a `start` chunk carrying
// the response's message id, and end it with `finish`, or with `abort` when the
// model call is aborted.
export async function* streamMockResponse({ abortSignal, onEnd }: MockResponseOptions): AsyncGenerator<UIMessageChunk> {
  const messageId = crypto.randomUUID();
  const textId = crypto.randomUUID();
  let text = '';

  yield { type: 'start', messageId };
  yield { type: 'text-start', id: textId };
  for (const token of tokenize(RESPONSE_TEXT)) {
    // Simulate inter-token latency from the model.
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 120 + 40));
    if (abortSignal.aborted) break;
    text += token;
    yield { type: 'text-delta', id: textId, delta: token };
  }

  if (abortSignal.aborted) {
    yield { type: 'abort' };
  } else {
    yield { type: 'text-end', id: textId };
    yield { type: 'finish' };
  }
  onEnd({ id: messageId, role: 'assistant', parts: [{ type: 'text', text }] });
}
