// Agent's HTTP endpoint
// In production this is the endpoint on your server that the page POSTs a run's
// input to, for example a Next.js route handler at app/api/agent/route.ts, and
// the agent's Ably client comes from @ably/pubsub-server. It runs in the browser
// here, behind the fake server in server.ts, so the example is self-contained,
// but the AI Transport SDK code is the same as a production agent.
import { EventType, type Message, type RunAgentInput } from '@ag-ui/core';
import { createClient } from '@ably/pubsub-device';
import { agUiAdaptor } from '@ably/ai-transport/ag-ui';
import { config } from './config';
import { runMockAgent } from './llm';

// A thread's messages, and the serial of the last message stored with them,
// which the page rewinds the channel to.
interface StoredThread {
  messages: Message[];
  serial?: string;
}

// A stand-in for your database, by channel name.
const threads = new Map<string, StoredThread>();
// A stand-in for a lock in your database: the threads with a run in progress.
const runningThreads = new Set<string>();

function recordMessages(channelName: string, messages: Message[], serial: string | undefined): void {
  const current = threads.get(channelName) ?? { messages: [] };
  threads.set(channelName, { messages: [...current.messages, ...messages], serial: serial ?? current.serial });
}

// The page POSTs the run's input, holding only the messages the run adds, and
// the thread's channel name.
export async function POST(request: Request): Promise<Response> {
  const { channelName, input } = (await request.json()) as { channelName: string; input: RunAgentInput };
  // A page that joins needs to start at a run boundary, so run one at a time.
  if (runningThreads.has(channelName)) {
    return new Response('A run is already in progress', { status: 409 });
  }
  runningThreads.add(channelName);
  // Answer straight away. The run streams over the channel, and the agent keeps
  // running after the request, so a reload doesn't stop it. In Next.js, run it
  // with after(). Release the lock however the agent ends.
  void run(channelName, input)
    .catch(console.error)
    .finally(() => runningThreads.delete(channelName));
  return new Response(null, { status: 202 });
}

// The stored thread, which the page loads before it subscribes.
export function GET(request: Request): Response {
  const channelName = new URL(request.url).searchParams.get('channel') ?? '';
  return Response.json(threads.get(channelName) ?? { messages: [] });
}

async function run(channelName: string, input: RunAgentInput): Promise<void> {
  // Each run gets its own client, closed when the run ends, so it receives
  // only the cancel messages sent while this run is in progress.
  const ably = createClient({ key: config.ABLY_KEY, clientId: 'agent' });
  const channel = ably.channels.get(channelName);
  // The adaptor publishes the run's input and events on the thread's channel.
  // The runId header marks every message of the run.
  const adaptor = agUiAdaptor(channel);
  const headers = { runId: input.runId };
  const controller = new AbortController();

  try {
    // Stop when the Stop button's cancel message arrives. Subscribe before the
    // run starts, so a cancel message sent while it streams reaches this agent.
    await channel.subscribe('cancel', () => controller.abort());

    // Publish the run's input, so every client shows the user's message, and
    // store the message with its serial. A page that loads during the run rewinds
    // to that serial, so it replays the whole run from RUN_STARTED.
    const { serial: inputSerial } = await adaptor.send({ type: 'run-input', input }, { headers });
    recordMessages(channelName, input.messages, inputSerial);

    // In production, run your AG-UI agent instead, and pipe its events as an
    // async iterable. The cancel message stops the run, not the pipe, so the run's
    // closing events still reach the channel.
    let reply: Message | undefined;
    const { serial } = await adaptor.pipe(
      runMockAgent({ input, signal: controller.signal, onEnd: (message) => (reply = message) }),
      { headers },
    );
    // A cancelled run has no result, so store nothing for it. A page that loads
    // later replays it from the stored serial, up to its cancelled outcome.
    if (reply && !controller.signal.aborted) {
      recordMessages(channelName, [reply], serial);
    }
  } catch (error) {
    // A run that fails ends without RUN_FINISHED, and every client would show it
    // in progress. Publish RUN_ERROR to end it.
    console.error(error);
    await adaptor
      .send({ type: EventType.RUN_ERROR, message: 'The agent failed to respond.' }, { headers })
      .catch(console.error);
  } finally {
    ably.close();
  }
}
