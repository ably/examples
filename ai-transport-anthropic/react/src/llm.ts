// Fake LLM
// Streams a canned reply as the `RawMessageStreamEvent`s that the Anthropic SDK's
// `client.messages.stream()` yields, and resolves `finalMessage()` with the reply
// as its `MessageStream` does. Because the events are the same, the agent that
// pipes them (see agent.ts) is the same as a production integration. Only the
// source of the tokens is mocked.
import type { Message, RawMessageStreamEvent, Usage } from '@anthropic-ai/sdk/resources/messages';

const RESPONSE_TEXT =
  "AI Transport's Anthropic adaptor publishes the Messages API's own stream events on an Ably channel, and each client reads them back with the Anthropic decoder. The reply outlives the request, so a tab that reloads during a reply replays it from the channel, and every tab subscribed to the conversation shows the same reply.";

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

const usageOf = (outputTokens: number): Usage => ({
  input_tokens: 12,
  output_tokens: outputTokens,
  cache_creation: null,
  cache_creation_input_tokens: null,
  cache_read_input_tokens: null,
  inference_geo: null,
  output_tokens_details: null,
  server_tool_use: null,
  service_tier: 'standard',
  speed: null,
});

// The parts of the SDK's `MessageStream` that the agent uses.
export interface MockMessageStream extends AsyncIterable<RawMessageStreamEvent> {
  finalMessage(): Promise<Message>;
}

// As the Messages API does, start the message, stream one text block as deltas,
// stop the block, set the stop reason, and stop the message. When the signal
// fires, throw as the SDK does when its request is aborted.
export function streamMockMessage({ signal }: { signal: AbortSignal }): MockMessageStream {
  const message: Message = {
    id: `msg_${crypto.randomUUID()}`,
    type: 'message',
    role: 'assistant',
    model: 'claude-opus-5-5',
    content: [],
    container: null,
    diagnostics: null,
    stop_details: null,
    stop_reason: null,
    stop_sequence: null,
    usage: usageOf(1),
  };
  let resolveFinal: (message: Message) => void = () => {};
  let rejectFinal: (error: unknown) => void = () => {};
  const final = new Promise<Message>((resolve, reject) => {
    resolveFinal = resolve;
    rejectFinal = reject;
  });
  // The agent reads the reply only when the stream succeeds.
  final.catch(() => {});

  async function* events(): AsyncGenerator<RawMessageStreamEvent> {
    const tokens = tokenize(RESPONSE_TEXT);
    let text = '';
    try {
      yield { type: 'message_start', message: { ...message, usage: usageOf(1) } };
      yield { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '', citations: null } };
      for (const token of tokens) {
        // Simulate inter-token latency from the model.
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 120 + 40));
        signal.throwIfAborted();
        text += token;
        yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: token } };
      }
      yield { type: 'content_block_stop', index: 0 };
      yield {
        type: 'message_delta',
        delta: { stop_reason: 'end_turn', stop_sequence: null, stop_details: null, container: null },
        usage: { ...usageOf(tokens.length), input_tokens: null },
      };
      yield { type: 'message_stop' };
      resolveFinal({
        ...message,
        content: [{ type: 'text', text, citations: null }],
        stop_reason: 'end_turn',
        usage: usageOf(tokens.length),
      });
    } catch (error) {
      rejectFinal(error);
      throw error;
    }
  }

  return { [Symbol.asyncIterator]: () => events(), finalMessage: () => final };
}
