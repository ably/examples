// POST /api/agent: your agent's HTTP endpoint, for example a Next.js route
// handler, which holds your Ably API key. It runs in the browser here, behind
// the fake server in routes.ts, but the AI Transport SDK code is the same.
import { createRealtimeClient } from '@ably/pubsub-server';
import { vercelAdaptor } from '@ably/ai-transport/vercel';
import type { UIMessage } from 'ai';
import { config } from '../config';
import { streamMockResponse } from '../llm';
import { saveMessage } from './store';

export const POST = async (request: Request): Promise<Response> => {
  const { channelName, message } = (await request.json()) as { channelName: string; message: UIMessage };
  // The client aborts its request to stop the response.
  const { signal } = request;
  const pubsubRealtimeClient = createRealtimeClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const adaptor = vercelAdaptor(pubsubRealtimeClient.channels.get(channelName));
  // Every message of the prompt and its response carries the prompt's id, so a
  // client can tell which prompt a response answers.
  const headers = { requestId: message.id };
  const responseId = crypto.randomUUID();
  // The response as far as it has reached the channel, and the serial of the
  // last message it landed on.
  let text = '';
  let serial: string | undefined;
  const response = (): UIMessage => ({ id: responseId, role: 'assistant', parts: [{ type: 'text', text }] });

  try {
    // Publish the prompt so every client sees it, and save it with its serial. A
    // client that loads while the response streams rewinds from the prompt.
    const { serial: promptSerial } = await adaptor.send({ type: 'user-message', message }, { headers });
    saveMessage(channelName, message, promptSerial);

    // In production, stream from your model provider instead:
    //   const result = streamText({ model, messages, abortSignal: signal });
    //   const stream = result.toUIMessageStream({ generateMessageId: () => responseId });
    const stream = streamMockResponse(responseId, signal);
    // pipeEach hands back each event once it is on the channel.
    for await (const published of adaptor.pipeEach(stream, { signal, headers })) {
      if (published.event.type === 'text-delta') {
        text += published.event.delta;
      }
      serial = published.serial ?? serial;
    }
    saveMessage(channelName, response(), serial);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (!signal.aborted) {
      throw error;
    }
    // The client stopped the response, so tell every client it has ended, and
    // save it as far as it streamed.
    const { serial: abortSerial } = await adaptor.send({ type: 'abort' }, { headers });
    saveMessage(channelName, response(), abortSerial ?? serial);
    return new Response(null, { status: 204 });
  } finally {
    pubsubRealtimeClient.close();
  }
};
