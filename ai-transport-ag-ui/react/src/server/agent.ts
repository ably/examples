// POST /api/agent: your agent's HTTP endpoint, for example a Next.js route
// handler, which holds your Ably API key. It runs in the browser here, behind
// the fake server in routes.ts, but the AI Transport SDK code is the same.
import { EventType, type AssistantMessage, type RunAgentInput } from '@ag-ui/core';
import { createRealtimeClient } from '@ably/pubsub-server';
import { agUiAdaptor } from '@ably/ai-transport/ag-ui';
import { config } from '../config';
import { runMockAgent } from '../llm';
import { saveMessages } from './store';

export const POST = async (request: Request): Promise<Response> => {
  // The input holds only the message the run adds: the agent keeps the rest of
  // the thread in its database.
  const { channelName, input } = (await request.json()) as { channelName: string; input: RunAgentInput };
  // The client aborts its request to stop the run.
  const { signal } = request;
  const pubsubRealtimeClient = createRealtimeClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const adaptor = agUiAdaptor(pubsubRealtimeClient.channels.get(channelName));
  // Every message of the run carries its runId.
  const { threadId, runId } = input;
  const headers = { runId };
  // The run's assistant message as far as it has reached the channel, and the
  // serial of the last message it landed on.
  let messageId = '';
  let messageOpen = false;
  let text = '';
  let serial: string | undefined;
  const reply = (): AssistantMessage[] => (text ? [{ id: messageId, role: 'assistant', content: text }] : []);

  try {
    // Publish the run's input so every client sees the user's message, and save
    // the message with its serial. A client that loads during the run rewinds
    // from the input, so it replays the whole run from RUN_STARTED.
    const { serial: inputSerial } = await adaptor.send({ type: 'run-input', input }, { headers });
    saveMessages(channelName, input.messages, inputSerial);

    // In production, run your AG-UI agent instead, and pass its events as an async iterable.
    const events = runMockAgent({ input, signal });
    // pipeEach hands back each event once it is on the channel.
    for await (const published of adaptor.pipeEach(events, { signal, headers })) {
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
    saveMessages(channelName, reply(), serial);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (!signal.aborted) {
      throw error;
    }
    // The client stopped the run, so finish it on every client with a cancelled
    // outcome, and save its message as far as it streamed. AG-UI requires the
    // message to end before the run finishes.
    if (messageOpen) {
      await adaptor.send({ type: EventType.TEXT_MESSAGE_END, messageId }, { headers });
    }
    const { serial: finishSerial } = await adaptor.send(
      { type: EventType.RUN_FINISHED, threadId, runId, outcome: { type: 'cancelled' } },
      { headers },
    );
    saveMessages(channelName, reply(), finishSerial ?? serial);
    return new Response(null, { status: 204 });
  } finally {
    pubsubRealtimeClient.close();
  }
};
