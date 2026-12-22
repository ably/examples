import React from 'react';
import type { Message } from '@ag-ui/client';
import { createClient, type PubSubClient } from '@ably/pubsub-device';
import { config } from './config';
import { ThreadAgent } from './join';
import './styles/styles.css';

// AG-UI's id for the conversation. Each page load starts a new thread.
const THREAD_ID = `ag-ui-${crypto.randomUUID()}`;

const PROMPT = 'How does AI Transport work with AG-UI?';

const Chat: React.FC<{ client: PubSubClient; threadId: string }> = ({ client, threadId }) => {
  // The channel that the agent publishes the thread's runs on.
  const channel = React.useMemo(() => client.channels.get(`ai:${threadId}`), [client, threadId]);
  // A ThreadAgent from join.ts. It POSTs each run to the agent's HTTP endpoint,
  // /api/agent, and reads the run from the thread's channel.
  const agent = React.useMemo(() => new ThreadAgent({ url: '/api/agent', threadId, channel }), [channel, threadId]);
  const [messages, setMessages] = React.useState<ReadonlyArray<Readonly<Message>>>([]);
  // True until the join ends: the stored thread is shown, and any run in progress has streamed to its end.
  const [loading, setLoading] = React.useState(true);
  // True while a run streams, whether this tab sent it or joined it.
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<Error>();

  React.useEffect(() => {
    let current = true;
    let runId: string | undefined;
    const { unsubscribe } = agent.subscribe({
      onMessagesChanged: ({ messages }) => setMessages([...messages]),
      // The tab that sent the run reads its runId from the run's input, and a
      // tab that joined the run reads it from RUN_STARTED.
      onRunInitialized: ({ input }) => {
        runId = input.runId;
      },
      onRunStartedEvent: ({ event }) => {
        runId = event.runId;
        setRunning(true);
      },
      onRunFinalized: () => setRunning(false),
      // abortRun() ends the run in this tab only, with a RUN_ERROR whose code is
      // abort, so ask the cancel endpoint to stop the agent too.
      onRunErrorEvent: ({ event }) => {
        if (event.code !== 'abort') return;
        void fetch('/api/agent/cancel', { method: 'POST', body: JSON.stringify({ runId }) });
      },
    });

    // Show the stored thread, then the runs after it from the channel.
    const join = async () => {
      const response = await fetch(`/api/conversation?channel=${encodeURIComponent(channel.name)}`);
      const stored = (await response.json()) as { messages: Message[]; serial?: string };
      if (!current) return;
      agent.setMessages(stored.messages);
      // Set a new controller, so readRunsAfter() can react to its abort signal if abortRun() is called.
      agent.abortController = new AbortController();
      // connect() reads the stored serial from forwardedProps.
      await agent.connectAgent({ forwardedProps: { serial: stored.serial } });
    };
    join()
      .catch((err: Error) => current && setError(err))
      .finally(() => current && setLoading(false));

    return () => {
      current = false;
      unsubscribe();
      // Stop reading a run in this tab. The agent keeps running.
      void agent.detachActiveRun();
    };
  }, [agent, channel]);

  const send = async () => {
    setError(undefined);
    setRunning(true);
    agent.addMessage({ id: crypto.randomUUID(), role: 'user', content: PROMPT });
    try {
      await agent.runAgent();
    } catch (err) {
      setError(err as Error);
    } finally {
      setRunning(false);
    }
  };
  const busy = loading || running;

  return (
    <>
      {/* flex-col-reverse keeps the scroll position at the newest message as it streams.
          mb-auto keeps the content at the top until it fills the box. */}
      <div className="p-4 border border-gray-300 rounded-lg bg-gray-50 h-40 overflow-y-auto mb-4 flex flex-col-reverse">
        <div className="mb-auto">
          {messages.length === 0 ? (
            <p className="text-gray-400">Select the prompt below to start a run.</p>
          ) : (
            messages.map((message) => (
              <div key={message.id} className="mb-3 whitespace-pre-wrap text-base leading-relaxed">
                <span className="font-bold capitalize">{message.role}: </span>
                {typeof message.content === 'string' ? message.content : null}
              </div>
            ))
          )}
          {error && <p className="text-red-500">{error.message}</p>}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => void send()}
          disabled={busy}
          className={`px-3 py-2 text-sm border rounded-md transition-colors ${
            busy
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
              : 'bg-white hover:bg-blue-50 border-gray-300 hover:border-blue-300 cursor-pointer'
          }`}
        >
          {PROMPT}
        </button>
        {running && (
          <button
            onClick={() => agent.abortRun()}
            className="px-3 py-2 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600"
          >
            Stop
          </button>
        )}
      </div>
    </>
  );
};

// The page creates the browser's Ably client, and shows the chat once the client exists.
const Page: React.FC = () => {
  const [client, setClient] = React.useState<PubSubClient>();

  React.useEffect(() => {
    const realtime = createClient({ key: config.ABLY_KEY, clientId: 'user' });
    setClient(realtime);
    // Closing the client also detaches the thread's channel.
    return () => realtime.close();
  }, []);

  if (!client) return null;

  return <Chat client={client} threadId={THREAD_ID} />;
};

const App: React.FC = () => {
  // `generation` keys the page, so Reload mounts a fresh one.
  const [generation, setGeneration] = React.useState(0);

  return (
    <div className="max-w-6xl mx-auto p-5 font-sans">
      <div className="mt-4 mb-2 flex justify-end">
        {/* Simulate a page reload: mount a fresh page, with a new Ably client, which loads the stored thread and joins a run in progress. */}
        <button
          onClick={() => setGeneration((n) => n + 1)}
          className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
        >
          Reload
        </button>
      </div>
      <Page key={generation} />
    </div>
  );
};

export default App;
