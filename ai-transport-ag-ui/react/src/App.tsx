import React from 'react';
import { createClient } from '@ably/pubsub-device';
import type { Message, RunAgentInput } from '@ag-ui/core';
import { agUiDecoder } from '@ably/ai-transport/ag-ui';
import { type Entry, endsRun, mergeEvent, toEntries } from './merge';
import { config } from './config';
import './styles/styles.css';

// The thread's channel. Each page load starts a new thread, and its id is the channel name.
const CHANNEL_NAME = `ai:ag-ui-${crypto.randomUUID()}`;

const PROMPT = 'How does AI Transport work with AG-UI?';

const client = createClient({ key: config.ABLY_KEY, clientId: 'user' });

// What the agent's HTTP endpoint returns: the stored messages, and the serial of
// the last message stored with them.
interface StoredThread {
  messages: Message[];
  serial?: string;
}

const Chat: React.FC = () => {
  const channel = client.channels.get(CHANNEL_NAME);
  const [entries, setEntries] = React.useState<Entry[]>([]);
  const [streaming, setStreaming] = React.useState(false);
  const [ready, setReady] = React.useState(false);

  // Load the stored thread, as a page load does, then rewind the channel to the
  // stored serial and subscribe a decoder. As the channel attaches it replays the
  // messages after that serial, so a run that is still in progress shows its text
  // so far, and then carries on live.
  React.useEffect(() => {
    let cancelled = false;
    // Each mount gets a new decoder, so it starts with no state from the last one.
    const decoder = agUiDecoder();
    decoder.onEvent(({ event }) => {
      if (event === undefined) {
        return;
      }
      setEntries((prev) => mergeEvent(prev, event));
      setStreaming(!endsRun(event));
    });
    decoder.onError((error) => console.error('decode failed', error));

    (async () => {
      const response = await fetch(`/api/chat?channel=${encodeURIComponent(CHANNEL_NAME)}`);
      const stored = (await response.json()) as StoredThread;
      if (cancelled) {
        return;
      }
      setEntries(toEntries(stored.messages));
      // A rewind applies when the channel attaches, so wait for the last mount's
      // detach before setting it. With no stored serial, there is nothing to replay.
      await channel.detach();
      await channel.setOptions({ params: stored.serial ? { rewind: stored.serial } : {} });
      if (cancelled) {
        return;
      }
      await channel.subscribe(decoder.receive);
      if (!cancelled) {
        setReady(true);
      }
    })().catch(console.error);

    return () => {
      cancelled = true;
      channel.unsubscribe(decoder.receive);
      // Detach, so the channel rewinds again on the next mount.
      channel.detach().catch(console.error);
    };
  }, [channel]);

  // Start a run with the user's message. The agent publishes the run's input to
  // the channel, so the message reaches every client, this one included, through
  // the decoder. The input holds only the message the run adds: the agent keeps
  // the rest of the thread in its database.
  const sendPrompt = async () => {
    setStreaming(true);
    const input: RunAgentInput = {
      threadId: CHANNEL_NAME,
      runId: crypto.randomUUID(),
      messages: [{ id: crypto.randomUUID(), role: 'user', content: PROMPT }],
      tools: [],
      context: [],
    };
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channelName: CHANNEL_NAME, input }),
    });
    if (!response.ok) {
      setStreaming(false);
      const text = await response.text();
      setEntries((prev) => [...prev, { id: crypto.randomUUID(), role: 'notice', text }]);
    }
  };

  // Tell the agent to stop with a cancel message on the channel. The agent ends
  // the run with a cancelled outcome, which reaches every client.
  const stop = () => {
    void channel.publish('cancel', {});
  };

  return (
    <>
      {/* flex-col-reverse keeps the scroll position at the newest message as it streams.
          mb-auto keeps the content at the top until it fills the box. */}
      <div className="p-4 border border-gray-300 rounded-lg bg-gray-50 h-40 overflow-y-auto mb-4 flex flex-col-reverse">
        <div className="mb-auto">
          {entries.length === 0 ? (
            <p className="text-gray-400">Select the prompt below to start a run.</p>
          ) : (
            entries.map((entry) =>
              entry.role === 'notice' ? (
                <p key={entry.id} className="mb-3 text-sm text-gray-500 italic">
                  {entry.text}
                </p>
              ) : (
                <div key={entry.id} className="mb-3 whitespace-pre-wrap text-base leading-relaxed">
                  <span className="font-bold capitalize">{entry.role}: </span>
                  {entry.text}
                </div>
              ),
            )
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => void sendPrompt()}
          disabled={!ready || streaming}
          className={`px-3 py-2 text-sm border rounded-md transition-colors ${
            !ready || streaming
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
              : 'bg-white hover:bg-blue-50 border-gray-300 hover:border-blue-300 cursor-pointer'
          }`}
        >
          {PROMPT}
        </button>
        {streaming && (
          <button onClick={stop} className="px-3 py-2 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600">
            Stop
          </button>
        )}
      </div>
    </>
  );
};

const App: React.FC = () => {
  // `generation` keys the chat, so Reload mounts a fresh one.
  const [generation, setGeneration] = React.useState(0);

  return (
    <div className="max-w-6xl mx-auto p-5 font-sans">
      <div className="mt-4 mb-2 flex justify-end">
        <button
          onClick={() => setGeneration((n) => n + 1)}
          className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
        >
          Reload
        </button>
      </div>
      <Chat key={generation} />
    </div>
  );
};

export default App;
