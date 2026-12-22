// Agent's HTTP endpoint
// In production this is the endpoint on your server that the chat transport
// POSTs to, for example a Next.js route handler at app/api/chat/route.ts, and
// the agent's Ably client comes from @ably/pubsub-server. It runs in the browser
// here, behind the fake server in server.ts, so the example is self-contained,
// but the AI Transport SDK code is the same as a production agent.
import type { UIMessage } from 'ai';
import { createClient } from '@ably/pubsub-device';
import { vercelAdaptor } from '@ably/ai-transport/vercel';
import { config } from './config';
import { streamMockResponse } from './llm';

// A stand-in for your database: each conversation's messages, by chat id.
const conversations = new Map<string, UIMessage[]>();
// A stand-in for a lock in your database: the conversations with a response in progress.
const runningTurns = new Set<string>();

// The chat transport POSTs { chatId, trigger, messageId, messages } for each
// turn. chatId is useChat's id, which is the conversation's channel name.
export async function POST(request: Request): Promise<Response> {
  const { chatId, messages } = (await request.json()) as { chatId: string; messages: UIMessage[] };
  // The chat transport cannot differentiate two responses on one channel, so
  // reject a turn while the conversation's previous response is still in
  // progress, for example just after a stop.
  if (runningTurns.has(chatId)) return new Response('A response is already streaming', { status: 409 });
  runningTurns.add(chatId);
  conversations.set(chatId, messages);
  // Answer straight away. The response streams over the channel, and the agent
  // keeps running after the request, so a reload doesn't stop it. In Next.js,
  // run it with after(). Release the lock however the agent ends.
  void respond(chatId, messages)
    .catch(console.error)
    .finally(() => runningTurns.delete(chatId));
  return new Response(null, { status: 202 });
}

// The stored conversation, which the page passes to useChat when it loads.
export function GET(request: Request): Response {
  const chatId = new URL(request.url).searchParams.get('chat') ?? '';
  return Response.json({ messages: conversations.get(chatId) ?? [] });
}

async function respond(chatId: string, messages: UIMessage[]): Promise<void> {
  // Each turn gets its own client, closed when the turn ends, so it receives
  // only the cancel messages sent while this turn runs.
  const ably = createClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const channel = ably.channels.get(chatId);
  // The adaptor publishes the response on the conversation's channel.
  const adaptor = vercelAdaptor(channel);
  const controller = new AbortController();

  try {
    // Stop when the Stop button's cancel message arrives. Subscribe before the
    // response starts, so a cancel message sent while it streams reaches this agent.
    await channel.subscribe('cancel', () => controller.abort());

    // In production, stream from your model provider instead:
    //   const result = streamText({
    //     model,
    //     messages: await convertToModelMessages(messages),
    //     abortSignal: controller.signal,
    //   });
    //   await adaptor.pipe(
    //     toUIMessageStream({
    //       stream: result.stream,
    //       originalMessages: messages,
    //       generateMessageId: () => crypto.randomUUID(),
    //       onEnd: ({ messages }) => conversations.set(chatId, messages),
    //     }),
    //   );
    // The cancel message aborts the model call, not the pipe, so the response
    // still ends with an abort chunk on the channel.
    await adaptor.pipe(
      streamMockResponse({
        abortSignal: controller.signal,
        onEnd: (response) => conversations.set(chatId, [...messages, response]),
      }),
    );
  } catch (error) {
    // useChat waits until a chunk ends the response, so publish an error chunk.
    console.error(error);
    await adaptor.send({ type: 'error', errorText: 'The agent failed to respond.' });
  } finally {
    ably.close();
  }
}
