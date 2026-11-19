// Agent's HTTP endpoint
// In production this is the endpoint on your server that the page POSTs to, for
// example a Next.js route handler at app/api/chat/route.ts, and the agent's Ably
// client comes from @ably/pubsub-server. It runs in the browser here, behind the
// fake server in server.ts, so the example is self-contained, but the AI
// Transport SDK code is the same as a production agent.
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages';
import { createClient } from '@ably/pubsub-device';
import { anthropicAdaptor } from '@ably/ai-transport/anthropic';
import { config } from './config';
import { streamMockMessage } from './llm';

// A conversation's messages, and the serial of the last message stored with
// them, which the page rewinds the channel to.
interface StoredConversation {
  messages: MessageParam[];
  serial?: string;
}

// A stand-in for your database, by channel name.
const conversations = new Map<string, StoredConversation>();
// A stand-in for a lock in your database: the conversations with a reply in progress.
const runningTurns = new Set<string>();

function recordMessages(channelName: string, messages: MessageParam[], serial: string | undefined): void {
  const current = conversations.get(channelName) ?? { messages: [] };
  conversations.set(channelName, { messages: [...current.messages, ...messages], serial: serial ?? current.serial });
}

// The page POSTs the user's message and the conversation's channel name.
export async function POST(request: Request): Promise<Response> {
  const { channelName, messages } = (await request.json()) as { channelName: string; messages: MessageParam[] };
  // The model needs the previous reply as history, so run one turn at a time.
  if (runningTurns.has(channelName)) {
    return new Response('A reply is already streaming', { status: 409 });
  }
  runningTurns.add(channelName);
  // Answer straight away. The reply streams over the channel, and the agent
  // keeps running after the request, so a reload doesn't stop it. In Next.js,
  // run it with after(). Release the lock however the agent ends.
  void respond(channelName, messages)
    .catch(console.error)
    .finally(() => runningTurns.delete(channelName));
  return new Response(null, { status: 202 });
}

// The stored conversation, which the page loads before it subscribes.
export function GET(request: Request): Response {
  const channelName = new URL(request.url).searchParams.get('channel') ?? '';
  return Response.json(conversations.get(channelName) ?? { messages: [] });
}

async function respond(channelName: string, messages: MessageParam[]): Promise<void> {
  // Each turn gets its own client, closed when the turn ends, so it receives
  // only the cancel messages sent while this turn runs.
  const ably = createClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const channel = ably.channels.get(channelName);
  // The adaptor publishes the user's message and the reply on the conversation's channel.
  const adaptor = anthropicAdaptor(channel);
  const controller = new AbortController();

  try {
    // Stop when the Stop button's cancel message arrives. Subscribe before the
    // reply starts, so a cancel message sent while it streams reaches this agent.
    await channel.subscribe('cancel', () => controller.abort());

    // Publish the user's message, so every client shows it, and store it with
    // its serial. A page that loads while the reply streams rewinds to that
    // serial, so it replays the whole reply.
    const { serial: inputSerial } = await adaptor.send({ type: 'input', messages });
    recordMessages(channelName, messages, inputSerial);

    // In production, call the Messages API instead, with the stored messages as
    // history, and pass the stream to the pipe straight away:
    //   const stream = anthropic.messages.stream(
    //     { model: 'claude-opus-5-5', max_tokens: 4096, messages: [...history, ...messages] },
    //     { signal: controller.signal },
    //   );
    const stream = streamMockMessage({ signal: controller.signal });
    const { serial } = await adaptor.pipe(stream, { signal: controller.signal });
    // The reply the SDK built on the agent, which keeps its text for the next turn.
    const reply = await stream.finalMessage();
    recordMessages(channelName, [{ role: 'assistant', content: reply.content }], serial);
  } catch (error) {
    // The SDK throws a failed reply's error event rather than yielding it, and a
    // stopped reply ends without an event that says so, so every client would
    // show the reply streaming. Publish the Messages API's error event to end it.
    const stopped = controller.signal.aborted;
    if (!stopped) {
      console.error(error);
    }
    await adaptor
      .send({
        type: 'error',
        error: { type: 'api_error', message: stopped ? 'The reply was stopped.' : 'The agent failed to respond.' },
        request_id: null,
      })
      .catch(console.error);
  } finally {
    ably.close();
  }
}
