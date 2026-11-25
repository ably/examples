// POST /api/agent: your agent's HTTP endpoint, for example a Next.js route
// handler, which holds your Ably API key. It runs in the browser here, behind
// the fake server in routes.ts, but the AI Transport SDK code is the same.
import { createRealtimeClient } from '@ably/pubsub-server';
import { openaiAdaptor } from '@ably/ai-transport/openai';
import type { EasyInputMessage, ResponseOutputMessage } from 'openai/resources/responses/responses';
import { config } from '../config';
import { streamMockResponse } from '../llm';
import { saveItems } from './store';

export const POST = async (request: Request): Promise<Response> => {
  const { channelName, requestId, prompt } = (await request.json()) as {
    channelName: string;
    requestId: string;
    prompt: EasyInputMessage;
  };
  // The client aborts its request to stop the response.
  const { signal } = request;
  const pubsubRealtimeClient = createRealtimeClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const adaptor = openaiAdaptor(pubsubRealtimeClient.channels.get(channelName));
  // Every message of the prompt and its response carries the request's id, so a
  // client can tell which request a response answers.
  const headers = { requestId };
  // The response's message as far as it has reached the channel, and the serial
  // of the last message it landed on.
  let itemId = '';
  let text = '';
  let serial: string | undefined;
  // Output messages are valid Responses API input, so the next response takes them as history.
  const response = (status: ResponseOutputMessage['status']): ResponseOutputMessage[] =>
    text
      ? [
          {
            type: 'message',
            id: itemId,
            role: 'assistant',
            status,
            content: [{ type: 'output_text', text, annotations: [] }],
          },
        ]
      : [];

  try {
    // Publish the prompt so every client sees it, and save it with its serial. A
    // client that loads while the response streams rewinds from the prompt.
    const { serial: promptSerial } = await adaptor.send({ type: 'input', items: [prompt] }, { headers });
    saveItems(channelName, [prompt], promptSerial);

    // In production, call the Responses API instead, with the stored items as history:
    //   const stream = await openai.responses.create(
    //     { model: 'gpt-5.5', input: [...history, prompt], stream: true },
    //     { signal },
    //   );
    const stream = streamMockResponse({ signal });
    // pipeEach hands back each event once it is on the channel.
    for await (const published of adaptor.pipeEach(stream, { signal, headers })) {
      if (published.event.type === 'response.output_text.delta') {
        itemId = published.event.item_id;
        text += published.event.delta;
      }
      serial = published.serial ?? serial;
    }
    saveItems(channelName, response('completed'), serial);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (!signal.aborted) {
      throw error;
    }
    // The client stopped the response. The Responses API has no event for that,
    // so end it on every client with its error event, and save it as far as it streamed.
    const { serial: errorSerial } = await adaptor.send(
      { type: 'error', code: null, message: 'The response was stopped.', param: null, sequence_number: 0 },
      { headers },
    );
    saveItems(channelName, response('incomplete'), errorSerial ?? serial);
    return new Response(null, { status: 204 });
  } finally {
    pubsubRealtimeClient.close();
  }
};
