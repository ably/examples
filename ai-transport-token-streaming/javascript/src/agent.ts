// Agent
// In production this runs on a server, for example a Next.js route handler, and
// the client wakes it with an HTTP request. It runs in the browser here so the
// example is self-contained, but the AI Transport SDK code is the same as a real
// agent endpoint.
import { createRealtimeClient } from '@ably/pubsub-server';
import { createTransport } from '@ably/ai-transport';
import { vercel } from '@ably/ai-transport/vercel';
import { streamMockResponse } from './llm';
import { config } from './config';

// Stream one response to the channel. The `requestId` header goes on every
// message of the response, so a client can tell which prompt it answers. The
// signal stands in for the HTTP request's signal, which fires when the client
// cancels the request.
export const runAgent = async (channelName: string, requestId: string, signal: AbortSignal): Promise<void> => {
  const pubsubRealtimeClient = createRealtimeClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const transport = createTransport({ client: pubsubRealtimeClient, channelName, codec: vercel });
  const headers = { requestId };

  try {
    // In production, stream from your model provider instead:
    //   const result = streamText({ model, messages, abortSignal: signal });
    //   await transport.pipe(result.toUIMessageStream({ generateMessageId: () => crypto.randomUUID() }), { signal, headers });
    await transport.pipe(streamMockResponse(crypto.randomUUID(), signal), { signal, headers });
  } catch (error) {
    // The request was cancelled, so tell every client the response has ended.
    if (signal.aborted) {
      await transport.send({ type: 'abort' }, { headers });
      return;
    }
    throw error;
  } finally {
    await transport.close();
    pubsubRealtimeClient.close();
  }
};
