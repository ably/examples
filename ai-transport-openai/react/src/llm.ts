// Fake LLM
// Streams a canned response as the `ResponseStreamEvent`s that the OpenAI SDK
// yields for `client.responses.create({ stream: true })`. Because the events are
// the same, the agent that pipes them (see server/agent.ts) is the same as a production
// integration. Only the source of the tokens is mocked.
import type {
  Response,
  ResponseOutputMessage,
  ResponseOutputText,
  ResponseStreamEvent,
} from 'openai/resources/responses/responses';

const RESPONSE_TEXT =
  "AI Transport's OpenAI adaptor publishes the Responses API's own stream events on an Ably channel, and each client reads them back with the OpenAI decoder. The response outlives the request, so a tab that reloads during a response replays it from the channel, and every tab subscribed to the conversation shows the same response.";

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

// The response object that the lifecycle events carry, with the fields a real response sets.
const responseOf = (id: string, output: ResponseOutputMessage[]): Response => ({
  id,
  object: 'response',
  created_at: Math.floor(Date.now() / 1000),
  status: output.length > 0 ? 'completed' : 'in_progress',
  model: 'gpt-5.5',
  output,
  output_text: output
    .map((item) => item.content.map((part) => (part.type === 'output_text' ? part.text : '')))
    .join(''),
  error: null,
  incomplete_details: null,
  instructions: null,
  metadata: null,
  parallel_tool_calls: true,
  temperature: null,
  tool_choice: 'auto',
  tools: [],
  top_p: null,
});

// As the Responses API does, open the response, stream one message's text as
// deltas, close the message, and end with `response.completed`. When the signal
// fires, throw as the OpenAI SDK does when its request is aborted.
export async function* streamMockResponse({ signal }: { signal: AbortSignal }): AsyncGenerator<ResponseStreamEvent> {
  const responseId = `resp_${crypto.randomUUID()}`;
  const itemId = `msg_${crypto.randomUUID()}`;
  let sequence = 0;
  let text = '';

  yield { type: 'response.created', response: responseOf(responseId, []), sequence_number: sequence++ };
  yield {
    type: 'response.output_item.added',
    output_index: 0,
    item: { type: 'message', id: itemId, role: 'assistant', status: 'in_progress', content: [] },
    sequence_number: sequence++,
  };
  yield {
    type: 'response.content_part.added',
    item_id: itemId,
    output_index: 0,
    content_index: 0,
    part: { type: 'output_text', text: '', annotations: [] },
    sequence_number: sequence++,
  };
  for (const token of tokenize(RESPONSE_TEXT)) {
    // Simulate inter-token latency from the model.
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 120 + 40));
    signal.throwIfAborted();
    text += token;
    yield {
      type: 'response.output_text.delta',
      item_id: itemId,
      output_index: 0,
      content_index: 0,
      delta: token,
      logprobs: [],
      sequence_number: sequence++,
    };
  }

  const part: ResponseOutputText = { type: 'output_text', text, annotations: [] };
  const message: ResponseOutputMessage = {
    type: 'message',
    id: itemId,
    role: 'assistant',
    status: 'completed',
    content: [part],
  };
  yield {
    type: 'response.output_text.done',
    item_id: itemId,
    output_index: 0,
    content_index: 0,
    text,
    logprobs: [],
    sequence_number: sequence++,
  };
  yield {
    type: 'response.content_part.done',
    item_id: itemId,
    output_index: 0,
    content_index: 0,
    part,
    sequence_number: sequence++,
  };
  yield { type: 'response.output_item.done', output_index: 0, item: message, sequence_number: sequence++ };
  yield { type: 'response.completed', response: responseOf(responseId, [message]), sequence_number: sequence++ };
}
