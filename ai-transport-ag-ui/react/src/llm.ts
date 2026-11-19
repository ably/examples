// Fake agent run
// Streams a canned run as the AG-UI events that an AG-UI agent emits: the run's
// lifecycle events and one assistant message's text events. Because the events
// are the same, the agent that pipes them (see agent.ts) is the same as a
// production integration. Only the source of the events is mocked.
import { type AssistantMessage, type Event as AgUiEvent, EventType, type RunAgentInput } from '@ag-ui/core';

const RESPONSE_TEXT =
  "AI Transport's AG-UI adaptor publishes your agent's AG-UI events on an Ably channel, and each client reads them back with the AG-UI decoder. The run outlives the request, so a tab that reloads during a run replays it from the channel, and every tab subscribed to the conversation shows the same run.";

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

interface MockRunOptions {
  input: RunAgentInput;
  // Stops the run, as your agent framework's abort does.
  signal: AbortSignal;
  // Receives the run's assistant message once the run has ended.
  onEnd: (message: AssistantMessage) => void;
}

// Open the run, stream one assistant message, and finish the run. When the
// signal fires, close the message and finish the run with a `cancelled` outcome,
// so every client sees the run end.
export async function* runMockAgent({ input, signal, onEnd }: MockRunOptions): AsyncGenerator<AgUiEvent> {
  const { threadId, runId } = input;
  const messageId = crypto.randomUUID();
  let text = '';

  yield { type: EventType.RUN_STARTED, threadId, runId };
  yield { type: EventType.TEXT_MESSAGE_START, messageId, role: 'assistant' };
  for (const token of tokenize(RESPONSE_TEXT)) {
    // Simulate inter-token latency from the model.
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 120 + 40));
    if (signal.aborted) {
      break;
    }
    text += token;
    yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta: token };
  }
  yield { type: EventType.TEXT_MESSAGE_END, messageId };
  yield {
    type: EventType.RUN_FINISHED,
    threadId,
    runId,
    outcome: { type: signal.aborted ? 'cancelled' : 'success' },
  };
  onEnd({ id: messageId, role: 'assistant', content: text });
}
