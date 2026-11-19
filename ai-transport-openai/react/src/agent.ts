// Agent's HTTP endpoint
// In production this is the endpoint on your server that the page POSTs to, for
// example a Next.js route handler at app/api/chat/route.ts, and the agent's Ably
// client comes from @ably/pubsub-server. It runs in the browser here, behind the
// fake server in server.ts, so the example is self-contained, but the AI
// Transport SDK code is the same as a production agent.
import type { ResponseInputItem, ResponseOutputItem, ResponseStreamEvent } from 'openai/resources/responses/responses';
import { createClient } from '@ably/pubsub-device';
import { openaiAdaptor } from '@ably/ai-transport/openai';
import { config } from './config';
import { streamMockResponse } from './llm';

// A conversation's items, and the serial of the last message stored with them,
// which the page rewinds the channel to.
interface StoredConversation {
  items: ResponseInputItem[];
  serial?: string;
}

// A stand-in for your database, by channel name.
const conversations = new Map<string, StoredConversation>();
// A stand-in for a lock in your database: the conversations with a response in progress.
const runningTurns = new Set<string>();

function recordItems(channelName: string, items: ResponseInputItem[], serial: string | undefined): void {
  const current = conversations.get(channelName) ?? { items: [] };
  conversations.set(channelName, { items: [...current.items, ...items], serial: serial ?? current.serial });
}

// The page POSTs the user's input items and the conversation's channel name.
export async function POST(request: Request): Promise<Response> {
  const { channelName, items } = (await request.json()) as { channelName: string; items: ResponseInputItem[] };
  // The model needs the previous response's output as input, so run one turn at a time.
  if (runningTurns.has(channelName)) {
    return new Response('A response is already streaming', { status: 409 });
  }
  runningTurns.add(channelName);
  // Answer straight away. The response streams over the channel, and the agent
  // keeps running after the request, so a reload doesn't stop it. In Next.js,
  // run it with after(). Release the lock however the agent ends.
  void respond(channelName, items)
    .catch(console.error)
    .finally(() => runningTurns.delete(channelName));
  return new Response(null, { status: 202 });
}

// The stored conversation, which the page loads before it subscribes.
export function GET(request: Request): Response {
  const channelName = new URL(request.url).searchParams.get('channel') ?? '';
  return Response.json(conversations.get(channelName) ?? { items: [] });
}

// Pass each event to the pipe, and keep the finished output items for your database.
async function* keepOutput(
  stream: AsyncIterable<ResponseStreamEvent>,
  onOutput: (output: ResponseOutputItem[]) => void,
): AsyncGenerator<ResponseStreamEvent> {
  for await (const event of stream) {
    if (event.type === 'response.completed') {
      onOutput(event.response.output);
    }
    yield event;
  }
}

async function respond(channelName: string, items: ResponseInputItem[]): Promise<void> {
  // Each turn gets its own client, closed when the turn ends, so it receives
  // only the cancel messages sent while this turn runs.
  const ably = createClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const channel = ably.channels.get(channelName);
  // The adaptor publishes the input and the response on the conversation's channel.
  const adaptor = openaiAdaptor(channel);
  const controller = new AbortController();

  try {
    // Stop when the Stop button's cancel message arrives. Subscribe before the
    // response starts, so a cancel message sent while it streams reaches this agent.
    await channel.subscribe('cancel', () => controller.abort());

    // Publish the user's input, so every client shows it, and store it with its
    // serial. A page that loads while the response streams rewinds to that serial,
    // so it replays the whole response.
    const { serial: inputSerial } = await adaptor.send({ type: 'input', items });
    recordItems(channelName, items, inputSerial);

    // In production, call the Responses API instead, with the stored items as history:
    //   const stream = await openai.responses.create(
    //     { model: 'gpt-5.5', input: [...history, ...items], stream: true },
    //     { signal: controller.signal },
    //   );
    const stream = streamMockResponse({ signal: controller.signal });
    let output: ResponseOutputItem[] = [];
    const { serial } = await adaptor.pipe(
      keepOutput(stream, (finished) => (output = finished)),
      { signal: controller.signal },
    );
    // Output items are valid Responses API input, so the next turn passes them back as they are.
    recordItems(channelName, output as ResponseInputItem[], serial);
  } catch (error) {
    // A stopped or failed response ends without an event that says so, and every
    // client would show it streaming. Publish an error event to end it.
    const stopped = controller.signal.aborted;
    if (!stopped) {
      console.error(error);
    }
    await adaptor
      .send({
        type: 'error',
        code: null,
        message: stopped ? 'The response was stopped.' : 'The agent failed to respond.',
        param: null,
        sequence_number: 0,
      })
      .catch(console.error);
  } finally {
    ably.close();
  }
}
