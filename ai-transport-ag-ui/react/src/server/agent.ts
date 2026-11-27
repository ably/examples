// POST /api/agent and POST /api/agent/cancel: your agent's HTTP endpoints, for
// example Next.js route handlers, which hold your Ably API key. They run in the
// browser here, behind the fake server in routes.ts, but the AI Transport SDK
// code is the same.
import { EventType, type AssistantMessage, type Event, type RunAgentInput } from '@ag-ui/core';
import { createRealtimeClient } from '@ably/pubsub-server';
import { agUiAdapter } from '@ably/ai-transport/ag-ui';
import { config } from '../config';
import { runMockAgent } from '../llm';
import { saveMessages } from './store';

// A stand-in for a job queue, which works within one process. The agent
// publishes a thread's runs one at a time, because the runs share the thread's
// channel, and most AG-UI events do not carry a runId, so an AG-UI client cannot
// differentiate the events of two runs. A run sent just after a stop waits here
// until the stopped run has ended.
const queues = new Map<string, Promise<void>>();
// The controller of each run that is queued or running, by runId.
const controllers = new Map<string, AbortController>();

const enqueue = (threadId: string, runId: string, run: (signal: AbortSignal) => Promise<void>): Promise<void> => {
  const controller = new AbortController();
  controllers.set(runId, controller);
  const previous = queues.get(threadId) ?? Promise.resolve();
  const next = previous.then(() => run(controller.signal)).finally(() => controllers.delete(runId));
  queues.set(
    threadId,
    next.catch(() => {}),
  );
  return next;
};

export const POST = async (request: Request): Promise<Response> => {
  // AblyAgent POSTs each run's RunAgentInput, as AG-UI's HttpAgent does.
  const input = (await request.json()) as RunAgentInput;
  // Answer straight away. The run streams over the thread's channel, and the
  // agent keeps running after the request, so a reload doesn't stop it. In
  // Next.js, run it with after().
  void enqueue(input.threadId, input.runId, (signal) => run(input, signal)).catch(console.error);
  return new Response(null, { status: 202 });
};

// The chat's cancel request when the user stops a run. The agent runs after the
// POST of its run has been answered, so aborting that POST does not stop it.
// Stop the run by its runId, so a cancel that arrives late does not stop the
// thread's next run.
//
// The controllers in this example are in memory, so this cancel reaches the
// agent only when the agent runs in the same process as this endpoint. In
// production, route the cancel to wherever the agent runs, as described in
// https://ably.com/docs/ai-transport/frameworks/ag-ui#stop.
// For example:
// - In a durable execution framework, such as Temporal, cancel the run's workflow.
// - Otherwise, publish a cancel message on the thread's channel, and have the
//   agent subscribe to the channel.
// - Or write the cancel to a durable store that the agent checks while it runs.
export const cancel = async (request: Request): Promise<Response> => {
  const { runId } = (await request.json()) as { runId: string };
  controllers.get(runId)?.abort();
  return new Response(null, { status: 204 });
};

async function run(input: RunAgentInput, signal: AbortSignal): Promise<void> {
  const { threadId, runId } = input;
  const channelName = `ai:${threadId}`;
  const pubsubRealtimeClient = createRealtimeClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const adapter = agUiAdapter(pubsubRealtimeClient.channels.get(channelName));
  // The user's message that started the run, the last message in the input.
  const prompt = input.messages[input.messages.length - 1];
  // The run's assistant message as far as it has reached the channel, and the
  // serial of the last message the run landed on.
  let messageId = '';
  let messageOpen = false;
  let text = '';
  let serial: string | undefined;
  const reply = (): AssistantMessage[] => (text ? [{ id: messageId, role: 'assistant', content: text }] : []);

  try {
    // In production, run your AG-UI agent instead, and pass its events as an async iterable.
    const events = withPrompt(runMockAgent({ input, signal }), { ...input, messages: [prompt] });
    // pipeEach hands back each event once it is on the channel.
    for await (const published of adapter.pipeEach(events, { signal })) {
      const { event } = published;
      if (event.type === EventType.TEXT_MESSAGE_START) {
        messageId = event.messageId;
        messageOpen = true;
      }
      if (event.type === EventType.TEXT_MESSAGE_CONTENT) {
        text += event.delta;
      }
      if (event.type === EventType.TEXT_MESSAGE_END) {
        messageOpen = false;
      }
      serial = published.serial ?? serial;
    }
  } catch (error) {
    if (signal.aborted) {
      // The user stopped the run, so finish it on every client with a cancelled
      // outcome. AG-UI requires the message to end before the run finishes.
      if (messageOpen) {
        await adapter.send({ type: EventType.TEXT_MESSAGE_END, messageId });
      }
      ({ serial } = await adapter.send({
        type: EventType.RUN_FINISHED,
        threadId,
        runId,
        outcome: { type: 'cancelled' },
      }));
    } else {
      // Every tab that reads the run waits until the run ends, so publish RUN_ERROR.
      console.error(error);
      ({ serial } = await adapter.send({ type: EventType.RUN_ERROR, message: 'The agent failed to respond.' }));
    }
  } finally {
    // Store the run once it has ended, with the serial of its last message, so a
    // tab that loads the thread reads the channel's messages after it.
    saveMessages(channelName, [prompt, ...reply()], serial);
    pubsubRealtimeClient.close();
  }
}

// Puts the run's prompt in its RUN_STARTED, so a tab that joins the run shows it.
async function* withPrompt(events: AsyncIterable<Event>, input: RunAgentInput): AsyncGenerator<Event> {
  for await (const event of events) {
    yield event.type === EventType.RUN_STARTED ? { ...event, input } : event;
  }
}
