// POST /api/agent: your agent's HTTP endpoint, for example a Next.js route
// handler, which holds your Ably API key. It runs in the browser here, behind
// the fake server in routes.ts, but the AI Transport SDK code is the same.
import { createRealtimeClient } from '@ably/pubsub-server';
import { anthropicAdaptor } from '@ably/ai-transport/anthropic';
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages';
import { config } from '../config';
import { streamMockMessage } from '../llm';
import { saveMessages } from './store';

export const POST = async (request: Request): Promise<Response> => {
  const { channelName, requestId, prompt } = (await request.json()) as {
    channelName: string;
    requestId: string;
    prompt: MessageParam;
  };
  // The client aborts its request to stop the reply.
  const { signal } = request;
  const pubsubRealtimeClient = createRealtimeClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const adaptor = anthropicAdaptor(pubsubRealtimeClient.channels.get(channelName));
  // Every message of the prompt and its reply carries the request's id, so a
  // client can tell which request a reply answers.
  const headers = { requestId };
  // The reply as far as it has reached the channel, and the serial of the last
  // message it landed on.
  let text = '';
  let serial: string | undefined;
  const reply = (): MessageParam[] => (text ? [{ role: 'assistant', content: text }] : []);

  try {
    // Publish the prompt so every client sees it, and save it with its serial. A
    // client that loads while the reply streams rewinds from the prompt.
    const { serial: promptSerial } = await adaptor.send({ type: 'input', messages: [prompt] }, { headers });
    saveMessages(channelName, [prompt], promptSerial);

    // In production, call the Messages API instead, with the stored messages as history:
    //   const stream = anthropic.messages.stream(
    //     { model: 'claude-opus-5-5', max_tokens: 4096, messages: [...history, prompt] },
    //     { signal },
    //   );
    const stream = streamMockMessage({ signal });
    // pipeEach hands back each event once it is on the channel.
    for await (const published of adaptor.pipeEach(stream, { signal, headers })) {
      const { event } = published;
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        text += event.delta.text;
      }
      serial = published.serial ?? serial;
    }
    saveMessages(channelName, reply(), serial);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (!signal.aborted) {
      throw error;
    }
    // The client stopped the reply. The Messages API has no event for that, so
    // end it on every client with its error event, and save it as far as it streamed.
    const { serial: errorSerial } = await adaptor.send(
      { type: 'error', error: { type: 'api_error', message: 'The reply was stopped.' }, request_id: null },
      { headers },
    );
    saveMessages(channelName, reply(), errorSerial ?? serial);
    return new Response(null, { status: 204 });
  } finally {
    pubsubRealtimeClient.close();
  }
};
